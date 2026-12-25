const mongoose=require("mongoose")

const orderSchema=new mongoose.Schema({

    userId:{
        type:String,
        required:true
    },
    items:{
        type:Array,
        required:true
    },
    amount:{
        type:Number,
        required:true
    },
    address:{
        type:Object,
        required:true
    },
    status:{
        type:String,
        default:"Pending"
    },
    date:{
        type:Date,
        default:Date.now
    },
    method: String,
    testCompleted: Boolean,
    checkoutStatus: {type:String,enum:["failed","expired"]},
    stripeSession: { type:String, select:false },
    upiAddress: String,
    upiReference: { type:String, select:false },
    confirmedReference: { type:String, unique:true, sparse:true, select:false },
    payment:{
        type:Boolean,
        default:false
    }
})

module.exports=mongoose.model("orderModel",orderSchema)
