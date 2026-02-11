import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: [true, "please provide a username"],
        unique: true,
        trim: true,
        minLength: [3, "username must be at least 3 characters"],
    },
    email:{
        type: String,
        required: [true, "please provide an email"],
        unique: true,
        trim: true,
        lowercase: true,
        match: [/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, "please provide a valid email"]
    },
    password:{
        type: String,
        required: [true, "please provide a password"],
        select: false,
        minLength: [6, "password must be at least 6 characters"],
    },
    profileImage:{
        type: String,
        default: null
    }
}, {
    timestamps: true
});
 // hash password before saving
userSchema.pre("save", async function() {
    if(!this.isModified("password")){
        return;
    }
    
    try {
        const salt = await bcrypt.genSalt(12);
        this.password = await bcrypt.hash(this.password, salt);
    } catch (err) {
        throw err;
    }
});

// compare password method
userSchema.methods.matchPassword = async function(enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};
const User = mongoose.model("User", userSchema);

export default User;