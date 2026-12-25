const Order = require("../models/order_model");
const User = require("../models/user_schema");
const Food = require("../models/food_schema");
const fallback = require("../config/menu.json");
const Stripe = require("stripe");
const key = process.env.STRIPE_SECRET_KEY?.trim();
const sandbox = /^sk_test_/.test(key || "");
const stripe = /^(sk_test_|sk_live_)/.test(key || "") ? Stripe(key,{timeout:10000,maxNetworkRetries:1}) : null;
let capabilities;
let expires = 0;

async function methods() {
    if (!stripe) return {card:false,hostedUPI:false};
    if (Date.now() < expires) return capabilities;
    if (sandbox) {
        // Check the server credential without creating a test session or listing charges.
        const balance = await stripe.balance.retrieve();
        capabilities = {card:false, testCard:balance.livemode === false, hostedUPI:false};
        expires = Date.now() + 60000;
        return capabilities;
    }
    const account = await stripe.accounts.retrieve();
    const card = account.charges_enabled === true && account.capabilities?.card_payments === "active";
    capabilities = {card, hostedUPI:card && account.country !== "IN" && process.env.STRIPE_UPI_ENABLED === "true"};
    expires = Date.now() + 60000;
    return capabilities;
}
const frontend = process.env.FRONTEND_URL || "https://feasto-two.vercel.app";
const delivery = 1000; // paise
const fail = (res, message, code = 400) => res.status(code).json({success:false, message});
const validId = id => typeof id === "string" && /^[\da-f]{24}$/i.test(id);

exports.methods = async (req,res) => {
    res.set("Cache-Control","no-store");
    try { return res.json(await methods()); }
    catch { return res.json({card:false,hostedUPI:false}); }
};

exports.quote = function quote(requested, menu) {
    if (!Array.isArray(requested) || !requested.length || requested.length > 100) return null;
    const catalog = new Map(menu.map(d => [String(d._id), d]));
    let total = delivery;
    const items = [];
    for (const line of requested) {
        const dish = catalog.get(line?._id);
        if (!dish || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 99) return null;
        catalog.delete(line._id);
        const price = Math.round(dish.price * 100);
        if (!Number.isSafeInteger(price) || price <= 0) return null;
        total += price * line.quantity;
        items.push({_id:line._id, name:dish.name, price:price/100, quantity:line.quantity});
    }
    return Number.isSafeInteger(total) ? {items,amount:total/100} : null;
};

exports.placeOrder = async (req,res) => {
    const {userId,items,address,method,amount} = req.body;
    if (!["upi","card","card_test","stripe_upi"].includes(method) || !address?.phoneNumber || !address.street)
        return fail(res,"Choose a payment method and complete the delivery address.");
    if (method === "card" && !stripe) return fail(res,"Live card payments are unavailable. Choose UPI.");
    try {
        if (method !== "upi") {
            const available = await methods();
            if (method === "card_test" ? !available.testCard : !available.card || (method === "stripe_upi" && !available.hostedUPI))
                return fail(res,"Stripe is unavailable. Choose direct UPI or try later.");
        }
        const menu = await Food.find({}, "name price").lean();
        const quote = exports.quote(items, menu.length ? menu : fallback);
        if (!quote || quote.amount !== amount) return fail(res,"Cart or prices changed. Refresh and review your cart.");
        const order = new Order({...quote,userId,address: sandbox && method === "card_test" ? {demo:true} : address,method});
        if (method === "upi") {
            order.upiAddress = process.env.UPI_ID || "bibeksah076@oksbi";
            await order.save();
            return res.json({success:true, orderId:order.id, amount:order.amount, upiAddress:order.upiAddress});
        }
        const lines = [...quote.items, {name:"Delivery",price:delivery/100,quantity:1}];
        const session = await stripe.checkout.sessions.create({
            mode:"payment", payment_method_types:[method === "stripe_upi" ? "upi" : "card"],
            customer_email:sandbox ? undefined : address.email, client_reference_id:order.id,
            metadata:{orderId:order.id},
            line_items:lines.map(item => ({
                quantity:item.quantity,
                price_data:{currency:"inr",unit_amount:Math.round(item.price*100),product_data:{name:item.name}}
            })),
            success_url:frontend+"/verify?orderId="+order.id,
            cancel_url:frontend+"/verify?cancelled=1&orderId="+order.id
        });
        if (session.livemode !== !sandbox) throw Error("Unexpected checkout mode");
        order.stripeSession = session.id;
        await order.save();
        return res.json({success:true,session_url:session.url});
    } catch {
        return fail(res,"Could not start checkout. Please try again.",503);
    }
};

async function markPaid(order, reference) {
    const updated = await Order.findOneAndUpdate({_id:order._id,payment:false},
        {$set:{payment:true,confirmedReference:reference}});
    if (!updated) return false;
    if (updated) {
        // Preserve items added or changed after checkout started.
        for (const item of order.items) {
            const field = "cartData." + item._id;
            await User.updateOne({_id:order.userId,[field]:item.quantity},{$unset:{[field]:1}});
        }
    }
    return true;
}

exports.confirmUPI = async (id, reference, amount) => {
    if (!validId(id) || !/^\d{12}$/.test(reference)) throw Error("Invalid order or reference");
    const order = await Order.findOne({_id:id,method:"upi",payment:false,upiReference:reference,amount});
    if (!order) throw Error("No matching unpaid UPI order");
    if (!await markPaid(order, reference)) throw Error("Already processed");
};

exports.review = async (req,res) => {
    const {orderId,reference,amount} = req.body;
    if (typeof reference !== "string" || !Number.isFinite(amount)) return fail(res,"Invalid payment details.");
    try {
        await exports.confirmUPI(orderId,reference,amount);
        return res.json({success:true});
    } catch { return fail(res,"Reference or amount mismatch, or already confirmed.",409); }
};

exports.reference = async (req,res) => {
    const {orderId,userId,reference} = req.body;
    if (!validId(orderId) || typeof reference !== "string" || !/^\d{12}$/.test(reference))
        return fail(res,"Enter the 12-digit UPI reference number.");
    try {
        const order = await Order.findOneAndUpdate({_id:orderId,userId,method:"upi",payment:false},
            {$set:{upiReference:reference}});
        if (!order) return fail(res,"Order unavailable. Check My Orders.");
        return res.json({success:true});
    } catch { return fail(res,"Unable to save reference.",503); }
};

exports.checkSession = async (order, session) => {
    const test = order.method === "card_test";
    if (session.livemode !== !test || session.payment_status !== "paid" || session.currency !== "inr" ||
        session.amount_total !== Math.round(order.amount*100) || session.id !== order.stripeSession ||
        session.metadata?.orderId !== order.id) return false;
    if (test) {
        await Order.updateOne({_id:order._id,method:"card_test",stripeSession:session.id},
            {$set:{testCompleted:true}});
        return true;
    }
    await markPaid(order, session.id);
    return true;
};

async function recordOutcome(order, status) {
    await Order.updateOne({_id:order._id,stripeSession:order.stripeSession,
        payment:false,testCompleted:{$ne:true}},{$set:{checkoutStatus:status}});
}

exports.unpaidStatus = (session, previous) => {
    const intent = session.payment_intent;
    if (session.payment_status === "paid" || intent?.status === "processing") return "pending";
    if (previous === "failed" || (intent?.status === "requires_payment_method" && intent.last_payment_error))
        return "failed";
    if (session.status === "expired") return "expired";
    if (intent?.status === "canceled") return "cancelled";
    return session.status === "open" ? "open" : "pending";
};

exports.verifyOrder = async (req,res) => {
    const {userId,orderId} = req.body;
    if (!validId(orderId)) return fail(res,"Invalid order.");
    try {
        const order = await Order.findOne({_id:orderId,userId}).select("+stripeSession");
        if (!order) return fail(res,"Order unavailable.",404);
        const test = order.method === "card_test";
        if (test && order.testCompleted) return res.json({success:false,testCompleted:true});
        if (order.payment) return res.json({success:true});
        if (!["card","card_test","stripe_upi"].includes(order.method) || !stripe || test !== sandbox || !order.stripeSession) return res.json({success:false});
        const session = await stripe.checkout.sessions.retrieve(order.stripeSession,{expand:["payment_intent"]});
        const verified = await exports.checkSession(order,session);
        if (verified) return res.json(test ? {success:false,testCompleted:true} : {success:true});
        const status = exports.unpaidStatus(session,order.checkoutStatus);
        if (["failed","expired"].includes(status) && status !== order.checkoutStatus)
            await recordOutcome(order,status);
        return res.json({success:false,status});
    } catch { return fail(res,"Payment verification unavailable.",503); }
};

exports.webhook = async (req,res) => {
    if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return res.sendStatus(503);
    let event;
    try {
        event = stripe.webhooks.constructEvent(req.body,req.headers["stripe-signature"],process.env.STRIPE_WEBHOOK_SECRET);
    } catch { return res.sendStatus(400); }
    const failed = event.type === "checkout.session.async_payment_failed";
    const expired = event.type === "checkout.session.expired";
    if (!failed && !expired && !["checkout.session.completed","checkout.session.async_payment_succeeded"].includes(event.type)) return res.sendStatus(200);
    try {
        const session = event.data.object;
        const order = await Order.findOne({method:{$in:["card","card_test","stripe_upi"]},stripeSession:session.id}).select("+stripeSession");
        if (!order && session.metadata?.orderId) return res.sendStatus(503);
        if (order && !order.payment && !order.testCompleted && session.livemode === (order.method !== "card_test")) {
            if (failed || expired) {
                await recordOutcome(order,failed || order.checkoutStatus === "failed" ? "failed" : "expired");
            } else {
                await exports.checkSession(order, session);
            }
        }
        return res.sendStatus(200);
    } catch { return res.sendStatus(500); }
};

exports.userOrders = async (req,res) => {
    try {
        const orders = await Order.find({userId:req.body.userId}).sort({date:-1}).select("+upiReference").lean();
        return res.json({success:true,data:orders});
    } catch { return fail(res,"Could not load orders.",503); }
};

exports.getOrdersAdmin = async (req,res) => {
    try {
        const orders = await Order.find({$or:[{payment:true},{method:"upi",upiReference:{$exists:true}}]})
            .select("+upiReference").sort({date:-1});
        return res.json({success:true,data:orders});
    } catch { return fail(res,"Could not load orders.",503); }
};

exports.updateStatus = async (req,res) => {
    const {orderId,status} = req.body;
    if (!validId(orderId) || typeof status !== "string") return fail(res,"Invalid status.");
    try {
        const order = await Order.findOneAndUpdate({_id:orderId,payment:true},{$set:{status}});
        return res.json({success:Boolean(order)});
    } catch { return fail(res,"Could not update status.",503); }
};
