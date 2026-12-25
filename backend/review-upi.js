// Run only from a trusted server shell with the store's database credentials.
require("dotenv").config();
const mongoose = require("mongoose");
const Order = require("./models/order_model");
const {confirmUPI} = require("./controllers/ordre_controller");

async function main() {
    const [action,id,reference,amount] = process.argv.slice(2);
    await mongoose.connect(process.env.Database_URL);
    if (action === "list") {
        const pending = await Order.find({method:"upi",payment:false,upiReference:{$exists:true}})
            .select("_id amount date upiAddress upiReference").lean();
        console.table(pending);
    } else if (action === "confirm" && id && reference && Number(amount) > 0) {
        await Order.init();
        await confirmUPI(id,reference,Number(amount));
        console.log("Bank credit recorded for order",id);
    } else throw Error("Use list or confirm ORDER_ID UTR AMOUNT_IN_RUPEES");
}
main().catch(err => {
    console.error(err.code === 11000 ? "Reference already used." : "Could not complete review. Check the database, order, UTR and amount.");
    process.exitCode = 1;
}).finally(()=>mongoose.disconnect());
