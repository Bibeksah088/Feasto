const user=require('../models/user_schema');
const validator=require('validator');
const bcrypt=require('bcryptjs');
const jwt=require('jsonwebtoken');

const createToken=(id)=>{
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is missing');
    }
    return jwt.sign({id},process.env.JWT_SECRET)
}

const findByEmail = email => user.findOne({email}).collation({locale:'en', strength:2});

function authError(res, err) {
    console.error('Authentication failed:', process.env.JWT_SECRET ? err.name : 'JWT_SECRET is missing');
    return res.status(500).json({
        success:false,
        message:'Account service unavailable. Please try again later.'
    });
}

exports.signup=async(req,res)=>{
    try{
        const {name,password}=req.body;
        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        if(typeof name !== 'string' || !name.trim()){
            return res.status(400).json({success:false, message:'Please provide your name'});
        }
        if(!validator.isEmail(email)){
            return res.status(400).json({
                success:false,
                message:'Please provide valid email'
            })
        }
        if(typeof password !== 'string' || Array.from(password).length < 8 ||
            !/[A-Z]/.test(password) || !/[a-z]/.test(password) ||
            !/[0-9]/.test(password) || !/[\p{P}\p{S}]/u.test(password)){
            return res.status(400).json({
                success:false,
                message:'Use 8+ characters with uppercase, lowercase, a number and a symbol'
            })
        }
        let user_data=await findByEmail(email);
        if(user_data){
           return res.status(400).json({
                success:false,
                message:'User already exists'
            })
        }

        let hashpassword=await bcrypt.hash(password,10);
        user_data=new user({
            name:name,
            email:email,
            password:hashpassword
        });
        const token=createToken(user_data._id);
        await user_data.save();
        return res.status(200).json({
            success:true,
            token:token,
            message:'User created successfully'
        });
    }
    catch(err){
        return authError(res, err);
    }
}

exports.login=async(req,res)=>{
    try{
        const {password}=req.body;
        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        if(!email || typeof password !== 'string' || !password){
            return res.status(400).json({
                success:false,
                message:'Please provide email and password'
            });
        }

        const user_data=await findByEmail(email);
        if(!user_data){
            return res.status(400).json({
                success:false,
                message:'User does not exist'
            });
        }
        const isMatch=await bcrypt.compare(password,user_data.password);
        if(!isMatch){
            return res.status(400).json({
                success:false,
                message:'Incorrect password'
            });
        }

        const token=createToken(user_data._id);
        
        return res.status(200).json({
            success:true,
            message:'User logged in successfully',
            token:token
        });
        
    }
    catch(err){
        return authError(res, err);
    }
}
