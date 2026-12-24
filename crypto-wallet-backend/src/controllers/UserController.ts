// src/controllers/UserController.ts
import { Request, Response, NextFunction, RequestHandler } from "express";
import User from "../models/userModel";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { sendVerificationEmail } from "../utils/emailService";
import { jwtSecret } from "../config/jwt";
import { randomInt } from "crypto";

export interface AuthRequest extends Request {
  user?: { id: string };
}

// Fields that never leave the server. The verification code in particular must only reach the user by email.
const PRIVATE_FIELDS = "-password -verificationCode -verificationCodeExpires";

const toPublicUser = (doc: { toObject: () => Record<string, unknown> }) => {
  const { password, verificationCode, verificationCodeExpires, ...rest } = doc.toObject();
  return rest;
};

export const register: RequestHandler = async (req, res, next) => {
  try {
    const { email, fullName, password, invitation, terms } = req.body;

    if (!email || !fullName || !password) {
      res.status(400).json({ error: "Fill in your name, email and password." });
      return;
    }

    if (typeof password !== "string" || password.length < 8) {
      res.status(400).json({ error: "The password needs at least 8 characters." });
      return;
    }

    if (!terms) {
      res.status(400).json({ error: "Accept the terms to create an account." });
      return;
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400).json({ error: "There’s already an account with this email." });
      return;
    }

    let inviterUser = null;
    
    if (invitation && invitation.trim() !== "") {
      inviterUser = await User.findOne({ myInvitationCode: invitation.trim() });
      if (!inviterUser) {
        res.status(400).json({ error: "That invitation code doesn’t exist." });
        return;
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      email,
      fullName,
      password: hashedPassword,
      invitationUsed: invitation || "",
      invitedBy: inviterUser ? inviterUser._id : null,
      terms,
      isAuthenticated: true,
    });
    
    await newUser.save();

    if (inviterUser) {
      await User.findByIdAndUpdate(
        inviterUser._id,
        {
          $push: { invitedUsers: newUser._id },
          $inc: { invitationCount: 1 }
        }
      );
    }

    const token = jwt.sign(
      { id: newUser._id },
      jwtSecret(),
      { expiresIn: "30d" }
    );

    const userWithoutPassword = toPublicUser(newUser);

    res.cookie("jwt", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      path: "/",
      maxAge: 1000 * 60 * 60 * 24 * 7,
    });

    res.status(201).json({ user: userWithoutPassword, token });
    return;
  } catch (error) {
    next(error);
  }
};

export const login: RequestHandler = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: "Enter your email and password." });
      return;
    }

    const user = await User.findOne({ email });
    if (!user) {
      res.status(400).json({ error: "Wrong email or password." });
      return;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      res.status(400).json({ error: "Wrong email or password." });
      return;
    }

    user.isAuthenticated = true;
    await user.save();

    const token = jwt.sign(
      { id: user._id },
      jwtSecret(),
      { expiresIn: "30d" }
    );

    const userWithoutPassword = toPublicUser(user);

    res.cookie("jwt", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    
    res.status(200).json({ user: userWithoutPassword, token });
    return;
  } catch (error) {
    next(error);
  }
};

export const logout: RequestHandler = async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Sign in first." });
      return;
    }

    await User.findByIdAndUpdate(userId, { isAuthenticated: false });
    
    res.clearCookie("jwt", {
      path: "/", 
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      secure: process.env.NODE_ENV === "production"
    });
    
    res.status(200).json({ message: "Signed out." });
  } catch (error) {
    next(error);
  }
};

export const updateProfile: RequestHandler = async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user?.id;
    const { fullName, email, profilePic } = req.body;

    if (!userId) {
      res.status(401).json({ error: "Sign in first." });
      return;
    }

    if (email) {
      const exists = await User.findOne({ email, _id: mongoose.trusted({ $ne: userId }) });
      if (exists) {
        res.status(400).json({ error: "There’s already an account with this email." });
        return;
      }
    }

    const current = await User.findById(userId).select("email");
    if (!current) {
      res.status(404).json({ error: "This account no longer exists." });
      return;
    }

    const updateData: { fullName?: string; email?: string; profilePic?: string; isEmailVerified?: boolean } = {};
    if (fullName) updateData.fullName = fullName;
    if (email && email !== current.email) {
      // A new address has to be verified again.
      updateData.email = email;
      updateData.isEmailVerified = false;
    }
    if (profilePic) updateData.profilePic = profilePic;

    const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true });

    if (!updatedUser) {
      res.status(404).json({ error: "This account no longer exists." });
      return;
    }

    res.status(200).json({ user: toPublicUser(updatedUser), message: "Profile saved." });
    return;
  } catch (error) {
    next(error);
  }
};

export const checkAuth: RequestHandler = async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Sign in first." });
      return;
    }

    const user = await User.findById(userId).select(PRIVATE_FIELDS);
    if (!user) {
      res.status(404).json({ error: "This account no longer exists." });
      return;
    }

    res.status(200).json({ user });
    return;
  } catch (error) {
    next(error);
  }
};

export const getInvitationStats: RequestHandler = async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Sign in first." });
      return;
    }

    const user = await User.findById(userId)
      .populate('invitedUsers', 'fullName email createdAt')
      .populate('invitedBy', 'fullName email')
      .select('myInvitationCode invitationCount invitedUsers invitedBy');

    if (!user) {
      res.status(404).json({ error: "This account no longer exists." });
      return;
    }

    res.status(200).json({
      myInvitationCode: user.myInvitationCode,
      invitationCount: user.invitationCount,
      invitedUsers: user.invitedUsers,
      invitedBy: user.invitedBy
    });
    return;
  } catch (error) {
    next(error);
  }
};

const generateVerificationCode = (): string => {
  return randomInt(100000, 1000000).toString(); // cryptographically secure, always 6 digits
};

export const sendVerificationCode: RequestHandler = async (req: AuthRequest, res, next) => {
  try {
    
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Sign in first." });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ error: "This account no longer exists." });
      return;
    }

    if (user.isEmailVerified) {
      res.status(400).json({ error: "This email is already verified." });
      return;
    }

    if (user.verificationCodeExpires && new Date() < user.verificationCodeExpires) {
      const timeLeft = Math.ceil((user.verificationCodeExpires.getTime() - new Date().getTime()) / 1000);
      res.status(400).json({ 
        error: `A code is already on its way. You can ask for another in ${timeLeft} seconds.`,
        timeLeft 
      });
      return;
    }

    const verificationCode = generateVerificationCode();
    const expiresAt = new Date(Date.now() + 2 * 60 * 1000);

    user.verificationCode = verificationCode;
    user.verificationCodeExpires = expiresAt;
    await user.save();

    try {
      await sendVerificationEmail(user.email, verificationCode);
      
      res.status(200).json({ 
        message: "Code sent.",
        expiresIn: 120
      });
    } catch (emailError) {
      console.error("Email sending failed:", emailError);
      
      // Clear the verification code since email failed
      user.verificationCode ="";
      user.verificationCodeExpires = null;
      await user.save();
      
      res.status(500).json({ error: "The email couldn’t be sent. Try again later." });
    }
    return;
  } catch (error) {
    console.error("Unexpected error in sendVerificationCode:", error);
    next(error);
  }
};

export const verifyEmail: RequestHandler = async (req: AuthRequest, res, next) => {
  try {
    
    const userId = req.user?.id;
    const { code } = req.body;

    if (!userId) {
      res.status(401).json({ error: "Sign in first." });
      return;
    }

    if (!code) {
      res.status(400).json({ error: "Enter the code." });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ error: "This account no longer exists." });
      return;
    }

    if (user.isEmailVerified) {
      res.status(400).json({ error: "This email is already verified." });
      return;
    }

    if (!user.verificationCode || !user.verificationCodeExpires) {
      res.status(400).json({ error: "Ask for a new code first." });
      return;
    }

    if (new Date() > user.verificationCodeExpires) {
      user.verificationCode = "";
      user.verificationCodeExpires = null;
      await user.save();
      
      res.status(400).json({ error: "That code has expired. Ask for a new one." });
      return;
    }

    const providedCode = code.trim();
    if (user.verificationCode !== providedCode) {
      res.status(400).json({ error: "That code isn’t right." });
      return;
    }

    user.isEmailVerified = true;
    user.verificationCode = "";
    user.verificationCodeExpires = null;
    await user.save();

    const userWithoutPassword = toPublicUser(user);

    res.status(200).json({ 
      message: "Email verified.",
      user: userWithoutPassword
    });
    return;
  } catch (error) {
    console.error("Unexpected error in verifyEmail:", error);
    next(error);
  }
};

export const getVerificationStatus: RequestHandler = async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Sign in first." });
      return;
    }

    const user = await User.findById(userId).select('isEmailVerified verificationCodeExpires');
    if (!user) {
      res.status(404).json({ error: "This account no longer exists." });
      return;
    }

    const now = new Date();
    const hasActiveCode = user.verificationCodeExpires && now < user.verificationCodeExpires;
    const timeLeft = hasActiveCode 
      ? Math.ceil((user.verificationCodeExpires!.getTime() - now.getTime()) / 1000)
      : 0;

    res.status(200).json({
      isEmailVerified: user.isEmailVerified,
      hasActiveCode: !!hasActiveCode,
      codeExpiresAt: user.verificationCodeExpires,
      timeLeft
    });
    return;
  } catch (error) {
    next(error);
  }
};
