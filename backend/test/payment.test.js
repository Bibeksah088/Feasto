const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../controllers/ordre_controller");
const Order = require("../models/order_model");
const User = require("../models/user_schema");
const menu = require("../config/menu.json");

test("catalog prices in rupees plus delivery, ignoring customer prices", () => {
    const items = [{_id:"2",quantity:1,price:0},{_id:"3",quantity:1,price:0}];
    assert.equal(api.quote(items,menu).amount,44);
    for (const quantity of [-1,0,1.5,100,"1"]) {
        assert.equal(api.quote([{_id:"2",quantity}],menu),null);
    }
    assert.equal(api.quote([items[0],items[0]],menu),null);
    assert.equal(api.quote([{_id:"unknown",quantity:1}],menu),null);
});

test("only matching paid live sessions can settle an order",async t => {
    const order = new Order({userId:"test",items:[],amount:44,stripeSession:"session"});
    const session = {id:"session",metadata:{orderId:order.id},currency:"inr",amount_total:4400,livemode:true,payment_status:"paid"};
    const update = t.mock.method(Order,"findOneAndUpdate",async()=>order);
    for (const changes of [{id:"other"},{currency:"usd"},{metadata:{}},{payment_status:"unpaid"},{amount_total:4401},{livemode:false}]) {
        assert.equal(await api.checkSession(order,{...session,...changes}),false);
    }
    assert.equal(update.mock.callCount(),0);
    assert.equal(await api.checkSession(order,session),true);
    assert.equal(update.mock.callCount(),1);
});

test("UPI reference and browser success flag do not settle payment",async t => {
    const order = new Order({method:"upi",amount:44,userId:"test",items:[]});
    const req = {body:{userId:"test",orderId:order.id,reference:"123456789012",success:true}};
    const res = {json:data=>data};
    const update = t.mock.method(Order,"findOneAndUpdate",async()=>order);
    t.mock.method(User,"updateOne",async()=>{});
    t.mock.method(Order,"findOne",()=>({select:async()=>order}));
    await api.reference(req,res);
    assert.deepEqual(update.mock.calls[0].arguments[1],{$set:{upiReference:req.body.reference}});
    assert.equal((await api.verifyOrder(req,res)).success,false);
    assert.equal(update.mock.callCount(),1);
});

test("merchant review checks reference, amount and unpaid state", async t => {
    const id = "123456789012345678901234";
    const reference = "123456789012";
    const order = new Order({_id:id,amount:44,items:[],userId:"test"});
    t.mock.method(Order,"findOne",async filter => {
        assert.equal(filter.payment,false);
        assert.equal(filter.method,"upi");
        return filter.upiReference === reference && filter.amount === 44 ? order : null;
    });
    const update = t.mock.method(Order,"findOneAndUpdate",async()=>order);
    await assert.rejects(api.confirmUPI(id,reference,43));
    await assert.rejects(api.confirmUPI(id,"111111111111",44));
    assert.equal(update.mock.callCount(),0);
    await api.confirmUPI(id,reference,44);
    assert.deepEqual(update.mock.calls[0].arguments[1],{$set:{payment:true,confirmedReference:reference}});
});

test("live Stripe checkout checks account capabilities and sends INR paise", async t => {
    const stripeModule = require.cache[require.resolve("stripe")];
    const originalStripe = stripeModule.exports;
    const originalKey = process.env.STRIPE_SECRET_KEY;
    const modulePath = require.resolve("../controllers/ordre_controller");
    const originalApi = require.cache[modulePath];
    t.after(() => {
        stripeModule.exports = originalStripe;
        require.cache[modulePath] = originalApi;
        if (originalKey === undefined) delete process.env.STRIPE_SECRET_KEY;
        else process.env.STRIPE_SECRET_KEY = originalKey;
    });
    const account = {country:"IN",charges_enabled:true,capabilities:{card_payments:"active"}};
    let session;
    stripeModule.exports = () => ({
        accounts:{retrieve:async()=>account},
        checkout:{sessions:{create:async payload=>{
            session = payload;
            return {livemode:true,id:"cs_mock",url:"https://example.invalid/checkout"};
        }}}
    });
    process.env.STRIPE_SECRET_KEY = "sk_live_" + "mock";
    delete require.cache[modulePath];
    const live = require(modulePath);
    const res = {set(){},json:data=>data};
    assert.deepEqual(await live.methods({},res),{card:true,hostedUPI:false});
    t.mock.method(require("../models/food_schema"),"find",()=>({lean:async()=>[]}));
    t.mock.method(Order.prototype,"save",async function(){assert.equal(this.stripeSession,"cs_mock");});
    const req = {body:{userId:"test",method:"card",items:[{_id:"2",quantity:2}],amount:46,
        address:{phoneNumber:"fake",street:"Test",email:"test@example.invalid"}}};
    assert.equal((await live.placeOrder(req,res)).success,true);
    assert.deepEqual(session.payment_method_types,["card"]);
    assert.equal(session.line_items.reduce((n,l)=>n+l.quantity*l.price_data.unit_amount,0),4600);
    assert.equal(session.metadata.orderId,session.client_reference_id);
    delete require.cache[modulePath];
    account.charges_enabled = false;
    assert.equal((await require(modulePath).methods({},res)).card,false);
});

test("sandbox checkout verifies only demo sessions and leaves paid orders and carts untouched", async t => {
    const stripeModule = require.cache[require.resolve("stripe")];
    const originalStripe = stripeModule.exports;
    const originalKey = process.env.STRIPE_SECRET_KEY;
    const path = require.resolve("../controllers/ordre_controller");
    const originalApi = require.cache[path];
    t.after(() => {
        stripeModule.exports = originalStripe;
        require.cache[path] = originalApi;
        if (originalKey === undefined) delete process.env.STRIPE_SECRET_KEY;
        else process.env.STRIPE_SECRET_KEY = originalKey;
    });
    const session = {id:"cs_mock_test",url:"https://example.invalid",livemode:false,
        amount_total:4600,currency:"inr",payment_status:"paid"};
    stripeModule.exports = () => ({
        balance:{retrieve:async()=>({livemode:false})},
        checkout:{sessions:{
            create:async payload=>{
                assert.equal(payload.customer_email,undefined);
                session.metadata = payload.metadata;
                return session;
            },
            retrieve:async()=>session
        }}
    });
    process.env.STRIPE_SECRET_KEY = "sk_test_" + "mock";
    delete require.cache[path];
    const demo = require(path);
    const res = {set(){},json:data=>data,status(){return this;}};
    assert.deepEqual(await demo.methods({},res),{card:false,testCard:true,hostedUPI:false});
    let order;
    t.mock.method(require("../models/food_schema"),"find",()=>({lean:async()=>[]}));
    t.mock.method(Order.prototype,"save",async function(){order=this;});
    const req = {body:{userId:"test",method:"card",items:[{_id:"2",quantity:2}],amount:46,
        address:{phoneNumber:"fake",street:"Test",email:"test@example.invalid"}}};
    assert.equal((await demo.placeOrder(req,res)).success,false);
    req.body.method = "card_test";
    assert.equal((await demo.placeOrder(req,res)).session_url,session.url);
    assert.deepEqual(order.address,{demo:true});
    assert.equal(await demo.checkSession(order,{...session,livemode:true}),false);
    t.mock.method(Order,"findOne",()=>({select:async()=>order}));
    const record = t.mock.method(Order,"updateOne",async()=>({matchedCount:1}));
    const paid = t.mock.method(Order,"findOneAndUpdate",async()=>order);
    const cart = t.mock.method(User,"updateOne",async()=>{});
    assert.deepEqual(await demo.verifyOrder({body:{orderId:order.id,userId:"test"}},res),
        {success:false,testCompleted:true});
    assert.deepEqual(record.mock.calls[0].arguments[1],{$set:{testCompleted:true}});
    assert.equal(paid.mock.callCount(),0);
    assert.equal(cart.mock.callCount(),0);
});

test("declines, expired sessions and unresolved payments have different outcomes", () => {
    const session = {status:"open",payment_status:"unpaid"};
    assert.equal(api.unpaidStatus(session),"open");
    assert.equal(api.unpaidStatus({...session,status:"expired"}),"expired");
    assert.equal(api.unpaidStatus({...session,payment_intent:{status:"requires_payment_method",last_payment_error:{code:"card_declined"}}}),"failed");
    assert.equal(api.unpaidStatus({...session,payment_intent:{status:"processing"}}),"pending");
    assert.equal(api.unpaidStatus({...session,payment_intent:{status:"canceled"}}),"cancelled");
    assert.equal(api.unpaidStatus({...session,status:"complete"},"failed"),"failed");
});
