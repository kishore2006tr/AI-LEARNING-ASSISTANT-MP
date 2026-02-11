import jwt from "jsonwebtoken";
import User from "../models/User.js";


// generate jwt token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "7d",
  });
};

// REGISTER
export const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      res.status(400);
      throw new Error("All fields are required");
    }

    const userExists = await User.findOne({
      $or: [{ email }, { username }],
    });

    if (userExists) {
      res.status(400);
      throw new Error(
        userExists.email === email
          ? "Email already exists"
          : "Username already exists"
      );
    }

    const user = await User.create({ username, email, password });

    res.status(201).json({
      success: true,
      data: {
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          profileImage: user.profileImage,
          createdAt: user.createdAt,
        },
        token: generateToken(user._id),
      },
      message: "User registered successfully",
    });
  } catch (error) {
    next(error);
  }
};

// LOGIN
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      throw new Error("Email and password required");
    }

    const user = await User.findOne({ email }).select("+password");

    console.log('Login attempt for email:', email);
    console.log('User found:', !!user);

    if (!user) {
      res.status(401);
      throw new Error("Invalid email or password");
    }
    
    //check password
    console.log('Checking password...');
    const isMatch = await user.matchPassword(password);
    console.log('Password match result:', isMatch);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }
    // generate token
    const token = generateToken(user._id);
    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          profileImage: user.profileImage,
        },
        token: token,
      },
      message: "Login successful",
    });
  } catch (error) {
    next(error);
  }
};

// GET PROFILE (by ID)
export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);


    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          profileImage: user.profileImage,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE PROFILE (by ID)
export const updateProfile = async (req, res, next) => {
  try {
    const{ username, email, profileImage } = req.body;

    const user = await User.findById(req.user._id);

    if(username) {
      user.username = username;
    }

    if(email) {
      user.email = email;
    }

    if(profileImage) {
      user.profileImage = profileImage;
    }

    await user.save();

    res.status(200).json({
      success: true,
      data: {
        id: user._id,
        username: user.username,
        email: user.email,
        profileImage: user.profileImage,
      },
      message: "Profile updated successfully",
    });
  } catch (error) {
    next(error);
  }
};

// CHANGE PASSWORD (by ID)
export const changePassword = async (req, res, next) => {
  try {

    const {currentPassword, newPassword} = req.body;

    if(!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: "Current password and new password required",
        statusCode: 400,
      });
    }
    const user = await User.findById(req.user._id).select("+password");
    //check current password
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid current password",
      });
    }
    //update password
    user.password = newPassword;
    await user.save();
    

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    next(error);
  }
};
