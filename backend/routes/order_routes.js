const express=require('express');
const orderRouter=express.Router();
const auth =require('../middlewares/auth.js');


const {placeOrder,verifyOrder,userOrders,getOrdersAdmin,updateStatus}=require('../controllers/ordre_controller.js');


const payments = require('../controllers/ordre_controller');
orderRouter.get('/methods', payments.methods);
orderRouter.post('/reference', auth, payments.reference);
orderRouter.post('/place',auth,placeOrder);

orderRouter.post('/verify',auth,verifyOrder);

orderRouter.post('/userorders',auth,userOrders);

function merchant(req,res,next) {
    const key = process.env.ORDER_ADMIN_KEY;
    if (!key || req.get("Authorization") !== "Bearer " + key) return res.sendStatus(403);
    next();
}
orderRouter.get("/list",merchant,getOrdersAdmin);
orderRouter.post("/confirm-upi",merchant,payments.review);

orderRouter.post('/status',merchant,updateStatus)



module.exports=orderRouter;