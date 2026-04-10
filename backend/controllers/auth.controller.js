const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { JWT_SECRET } = require('../config/env');
const ApiResponse = require('../utils/apiResponse');

const generateToken = (user) => {
  return jwt.sign(
    { userId: user._id, email: user.email, role: user.role, insurerId: user.insurerId },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
};

exports.register = async (req, res) => {
  try {
    const { email, password, name, role, insurerId } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return ApiResponse.error(res, 'Email already registered', 400);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ email, passwordHash, name, role, insurerId });

    const token = generateToken(user);
    const userData = user.toObject();
    delete userData.passwordHash;

    return ApiResponse.success(res, { user: userData, token }, 'User registered successfully', 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return ApiResponse.error(res, 'Invalid credentials', 401);
    }

    if (!user.isActive) {
      return ApiResponse.error(res, 'Account is deactivated', 403);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return ApiResponse.error(res, 'Invalid credentials', 401);
    }

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user);
    const userData = user.toObject();
    delete userData.passwordHash;

    return ApiResponse.success(res, { user: userData, token }, 'Login successful');
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash').populate('insurerId');
    return ApiResponse.success(res, user);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name } = req.body;
    const user = await User.findByIdAndUpdate(req.user._id, { name }, { new: true }).select('-passwordHash');
    return ApiResponse.success(res, user, 'Profile updated');
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().select('-passwordHash').populate('insurerId').sort({ createdAt: -1 });
    return ApiResponse.success(res, users);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

exports.updateUserStatus = async (req, res) => {
  try {
    const { isActive } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { isActive }, { new: true }).select('-passwordHash');
    if (!user) return ApiResponse.error(res, 'User not found', 404);
    return ApiResponse.success(res, user, `User ${isActive ? 'activated' : 'deactivated'}`);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};
