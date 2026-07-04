import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  Form,
  Input,
  Button,
  Tabs,
  message,
  Tooltip,
  Checkbox,
} from "antd";
// Import Framer Motion components
import { motion, AnimatePresence } from "framer-motion";
// Import all necessary icons from react-icons
import {
  FaSignInAlt,
  FaUserPlus,
  FaLock,
  FaEnvelope,
  FaKey,
  FaUser,
  FaUserCircle,
  FaArrowLeft,
} from "react-icons/fa";
import {
  MdSecurity,
} from "react-icons/md";
import { useAuth } from "../../App";
import axios from "axios";

const { TabPane } = Tabs;

// --- FRAMER MOTION VARIANTS ---
const containerVariants = {
  initial: { opacity: 0, y: 50 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 100, damping: 15, delay: 0.2 },
  },
  exit: { opacity: 0, y: -50, transition: { duration: 0.2 } },
};

const itemVariants = {
  initial: { opacity: 0, scale: 0.8 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { type: "spring", stiffness: 100, damping: 12 },
  },
};

export default function RoleBasedAuth() {
  const [selectedRole, setSelectedRole] = useState(null); // 'admin', 'employee', or null
  const [authStep, setAuthStep] = useState("role"); // 'role' or 'form'
  const [formType, setFormType] = useState("login"); // 'login' or 'register'
  const [loading, setLoading] = useState(false);
  const [adminAuthData, setAdminAuthData] = useState(null);
  const [showSecretKeyForm, setShowSecretKeyForm] = useState(false);
  const [remember, setRemember] = useState(true);
  const navigate = useNavigate();
  const authContext = useAuth();
  
  // Add null check for auth context
  if (!authContext) {
    return <div className="text-white text-center p-8 bg-gray-900 min-h-screen">Loading...</div>;
  }
  
  const { user: authUser, login, isLoading } = authContext;

  // Ant Design Form instances for easy data retrieval
  const [loginForm] = Form.useForm();
  const [registerForm] = Form.useForm();
  const [secretKeyForm] = Form.useForm();

  // Use environment variable for API URL or default to localhost
  const apiBaseUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";

  // Redirect already authenticated users
  useEffect(() => {
    if (!isLoading && authUser && authUser.role) {
      navigate(authUser.role === "admin" ? "/admin" : "/employee", {
        replace: true,
      });
    }
  }, [authUser, isLoading, navigate]);

  // Handle initial role selection
  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setAuthStep("form");
    setFormType("login"); // Default to login when selecting a role
    setShowSecretKeyForm(false); // Reset in case we came back from admin login flow
    loginForm.resetFields();
    registerForm.resetFields();
  };

  // Handle back button from form to role selection
  const handleBackToRole = () => {
    setAuthStep("role");
    setSelectedRole(null);
    setShowSecretKeyForm(false);
    setAdminAuthData(null);
  };

  // --- AUTHENTICATION LOGIC ---

  const handleLogin = async (values) => {
    setLoading(true);
    setAdminAuthData(null);
    setShowSecretKeyForm(false);

    try {
      const res = await axios.post(`${apiBaseUrl}/api/auth/signin`, {
        ...values,
        role: selectedRole,
      });

      const { token, role: userRole, user } = res.data;

      if (userRole === "admin") {
        // Admin login: save data and show the secret key form
        setAdminAuthData({ token, user, role: userRole });
        setShowSecretKeyForm(true);
        message.info(
          "Admin login requires a Secret Key for secondary verification."
        );
      } else {
        // Employee login: complete login immediately
        login(token, userRole, user, remember);
        message.success(`Welcome back, ${user.name}!`);
        navigate("/employee");
      }
    } catch (error) {
      message.error(
        error.response?.data?.error || "Login failed. Check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleValidationFailed = ({ errorFields }) => {
    if (errorFields && errorFields.length > 0) {
      // Show the first error in a popup alert
      message.error(errorFields[0].errors[0]);
    }
  };

  const verifyAdminSecretKey = async (values) => {
    if (!adminAuthData?.token) {
      message.error("Authentication session lost. Please sign in again.");
      setShowSecretKeyForm(false);
      setAuthStep("role");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(
        `${apiBaseUrl}/api/auth/verify-admin-key`,
        { key: values.secretKey },
        { headers: { Authorization: `Bearer ${adminAuthData.token}` } }
      );

      if (res.data.success) {
        login(adminAuthData.token, "admin", adminAuthData.user, remember);
        message.success(
          `Admin access granted, Welcome ${adminAuthData.user.name}!`
        );
        navigate("/admin");
      } else {
        message.error("Invalid Secret Key. Please try again.");
        secretKeyForm.resetFields();
      }
    } catch (error) {
      message.error(
        "Verification failed. Please check your key or try signing in again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (values) => {
    setLoading(true);
    try {
      const adminSecretKey =
        selectedRole === "admin" ? values.adminSecretKey : null;

      await axios.post(`${apiBaseUrl}/api/auth/signup`, {
        name: values.name,
        email: values.email,
        password: values.password,
        role: selectedRole,
        adminSecretKey: adminSecretKey,
      });

      message.success("Registration successful! Please log in.");
      setFormType("login");
      loginForm.setFieldsValue({ email: values.email });
    } catch (error) {
      message.error(
        error.response?.data?.error || "Registration failed. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const email = prompt("Enter your registered email:");
    if (!email) return;
    try {
      await axios.post(`${apiBaseUrl}/api/auth/forgot-password`, { email });
      message.success(
        "Password reset email sent successfully! Check your inbox."
      );
    } catch {
      message.error("Failed to send reset email. Email may not be registered.");
    }
  };

  // --- RENDER FUNCTIONS (with Framer Motion) ---
  const renderRoleSelection = () => (
  <motion.div
    key="role-selection"
    variants={containerVariants}
    initial="initial"
    animate="animate"
    exit="exit"
    className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto font-['Poppins']"
  >
    {/* Admin Button */}
    <motion.button
      variants={itemVariants}
      onClick={() => handleRoleSelect("admin")}
      className="group relative bg-white/10 backdrop-blur-2xl rounded-3xl py-8 px-8 border border-white/10 transition-all duration-300 hover:scale-[1.04] hover:shadow-2xl hover:shadow-[#17493E]/40 focus:outline-none"
    >
      {/* Subtle Hover Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#203A31]/40 via-[#17493E]/30 to-transparent rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity"></div>

      <div className="relative">
        {/* Icon Box (ORANGE THEME) */}
        <div className="w-20 h-20 bg-gradient-to-br from-[#FB590B] via-[#D75D04] to-[#FFAF3F] rounded-2xl flex items-center justify-center mb-4 mx-auto group-hover:rotate-6 transition-transform shadow-lg shadow-orange-500/20">
          <MdSecurity className="w-10 h-10 text-white" />
        </div>

        {/* Title */}
        <h3 className="text-[#DAF4E9] text-2xl font-bold mb-1">Admin Access</h3>

        {/* Description */}
        <p className="text-[#DAF4E9]/70 text-base">
          Full system control & monitoring
        </p>

        {/* Footer */}
        <div className="mt-4 flex items-center justify-center gap-2 text-[#DAF4E9]/60 text-sm">
          <FaLock className="w-4 h-4" />
          <span>Requires Secret Key</span>
        </div>
      </div>
    </motion.button>

    {/* Employee Button */}
    <motion.button
      variants={itemVariants}
      onClick={() => handleRoleSelect("employee")}
      className="group relative bg-white/10 backdrop-blur-2xl rounded-3xl py-8 px-8 border border-white/10 transition-all duration-300 hover:scale-[1.04] hover:shadow-2xl hover:shadow-[#17493E]/40 focus:outline-none"
    >
      {/* Subtle Hover Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#203A31]/40 via-[#17493E]/30 to-transparent rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity"></div>

      <div className="relative">
        {/* Icon Box (ORANGE THEME) */}
        <div className="w-20 h-20 bg-gradient-to-br from-[#FB590B] via-[#D75D04] to-[#FFAF3F] rounded-2xl flex items-center justify-center mb-4 mx-auto group-hover:rotate-6 transition-transform shadow-lg shadow-orange-500/20">
          <FaUserCircle className="w-10 h-10 text-white" />
        </div>

        {/* Title */}
        <h3 className="text-[#DAF4E9] text-2xl font-bold mb-1">Employee Access</h3>

        {/* Description */}
        <p className="text-[#DAF4E9]/70 text-base">
          Your daily workspace & tasks
        </p>

        {/* Footer */}
        <div className="mt-4 flex items-center justify-center gap-2 text-[#DAF4E9]/60 text-sm">
          <FaUser className="w-4 h-4" />
          <span>Standard Login</span>
        </div>
      </div>
    </motion.button>
  </motion.div>
);


  const renderAuthForm = () => (
    <motion.div
      key="auth-form"
      variants={containerVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="w-full max-w-2xl mx-auto font-['Poppins']"
    >
      <Card
        className="!bg-[#000000]/40 !backdrop-blur-3xl !border-white/10 rounded-3xl shadow-2xl overflow-hidden"
        style={{
          border: "1px solid rgba(255, 255, 255, 0.1)",
          backgroundColor: "transparent",
        }}
      >
        <div className="text-center mb-10">
          <div
  className={`w-24 h-24 ${
    selectedRole === "admin"
      ? "bg-gradient-to-br from-[#FB590B] via-[#D75D04] to-[#FFAF3F]"
      : "bg-white/10 backdrop-blur-md border border-white/20"
  } rounded-2xl flex items-center justify-center mb-6 mx-auto shadow-lg shadow-orange-500/20`}
>
            {selectedRole === "admin" ? (
              <MdSecurity className="w-12 h-12 !text-gray-100" />
            ) : (
              <FaUserCircle className="w-12 h-12 !text-gray-100" />
            )}
          </div>
          <h3 className="!text-gray-100 font-bold text-3xl mb-2">
            {selectedRole === "admin" ? "Admin Access" : "Employee Access"}
          </h3>
          <p className="!text-[#DAF4E9]/80 text-sm font-medium">
            Sign in or register for your portal.
          </p>
        </div>

        {showSecretKeyForm ? (
          <Form
            form={secretKeyForm}
            onFinish={verifyAdminSecretKey}
            onFinishFailed={handleValidationFailed}
            layout="vertical"
            requiredMark={false}
          >
            <h2 className="!text-gray-100 text-xl font-semibold mb-6 text-center border-b !border-white/10 pb-4">
              🔑 Two-Factor Verification
            </h2>
            <p className="text-sm text-center text-red-300 mb-4">
              Admin key is required to complete sign-in.
            </p>
            <Tooltip title="This key ensures only authorized personnel gain admin access.">
              <Form.Item
                name="secretKey"
                help={null}
                rules={[
                  {
                    required: true,
                    message: "Secret Key is empty or incorrect. Please fill the input.",
                  },
                ]}
              >
                <Input.Password
                  prefix={<FaKey className="w-4 h-4 !text-gray-100" />}
                  placeholder="Admin Secret Key"
                  size="large"
                  className="!rounded-xl !bg-white/5 !border-white/10 !text-gray-100 placeholder:!text-gray-100 hover:!border-white/20 focus:!border-white/30"
                />
              </Form.Item>
            </Tooltip>
            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                block
                size="large"
                className="!bg-[#17493E] !text-gray-100 font-['Poppins'] !font-semibold !outline-0 !border-0"
              >
                Verify & Continue
              </Button>
            </Form.Item>
            <Button
              type="link"
              onClick={handleBackToRole}
              block
              className="!text-gray-100 flex items-center justify-center gap-1"
            >
              <FaArrowLeft className="w-4 h-4" /> Change Role
            </Button>
          </Form>
        ) : (
          // --- LOGIN/REGISTER TABS (The main form) ---
          <Tabs
            activeKey={formType}
            onChange={(key) => {
              setFormType(key);
              registerForm.resetFields();
              loginForm.resetFields();
            }}
            className="custom-tabs"
          >
            <TabPane
              tab={
                <span className="flex items-center gap-1 !text-gray-100">
                  <FaSignInAlt className="w-4 h-4" /> Login
                </span>
              }
              key="login"
            >
              <Form
                form={loginForm}
                layout="vertical"
                onFinish={handleLogin}
                onFinishFailed={handleValidationFailed}
                autoComplete="off"
                requiredMark={false}
              >
                <Form.Item
                  name="email"
                  className="mb-3"
                  help={null}
                  rules={[
                  { required: true, message: "Email is empty. Please fill the input." },
                  { type: "email", message: "Incorrect format. Please add a correct email." },
                  ]}
                >
                  <Input
                    prefix={<FaEnvelope className="w-4 h-4 !text-gray-100" />}
                    placeholder="Email"
                    size="large"
                    className="!rounded-xl !bg-white/5 !border-white/10 !text-gray-100 placeholder:!text-gray-100 hover:!border-white/20 focus:!border-white/30"
                  />
                </Form.Item>
                <Form.Item
                  name="password"
                  className="mb-3"
                  help={null}
                  rules={[
                    { required: true, message: "Password is empty. Please fill the input." },
                  ]}
                >
                  <Input.Password
                    prefix={<FaLock className="w-4 h-4 !text-gray-100" />}
                    placeholder="Password"
                    size="large"
                    className="!rounded-xl !bg-white/5 !border-white/10 !text-gray-100 placeholder:!text-gray-100 hover:!border-white/20 focus:!border-white/30"
                  />
                </Form.Item>

                <div className="flex justify-between items-center mb-4">
                  <Checkbox
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="remember-check"
                  >
                    <span className="text-white">Remember me</span>
                  </Checkbox>
                  <Button
                    type="link"
                    onClick={handleForgotPassword}
                    className="!text-gray-100"
                  >
                    Forgot Password?
                  </Button>
                </div>

                <Form.Item>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={loading}
                    block
                    size="large"
                    className="!bg-[#17493E] !text-gray-100 font-['Poppins'] !font-semibold !outline-0 !border-0"
                  >
                    Login
                  </Button>
                </Form.Item>
                <Button
                  type="link"
                  onClick={handleBackToRole}
                  block
                  className="!text-gray-100 flex items-center justify-center gap-1"
                >
                  <FaArrowLeft className="w-4 h-4" /> Change Role
                </Button>
              </Form>
            </TabPane>

            <TabPane
              tab={
                <span className="flex items-center gap-1 text-white">
                  <FaUserPlus className="w-4 h-4" /> Register
                </span>
              }
              key="register"
            >
              <Form
                form={registerForm}
                layout="vertical"
                onFinish={handleRegister}
                onFinishFailed={handleValidationFailed}
                autoComplete="off"
                requiredMark={false}
              >
                <Form.Item
                  name="name"
                  className="mb-3"
                  help={null}
                  rules={[
                    { required: true, message: "Name is empty. Please fill the input." },
                  ]}
                >
                  <Input
                    prefix={<FaUser className="w-4 h-4 !text-gray-100" />}
                    placeholder="Full Name"
                    size="large"
                    className="!rounded-xl !bg-white/5 !border-white/10 !text-gray-100 placeholder:!text-gray-100 hover:!border-white/20 focus:!border-white/30"
                  />
                </Form.Item>
                <Form.Item
                  name="email"
                  className="mb-3"
                  help={null}
                  rules={[
                    { required: true, message: "Email is empty. Please fill the input." },
                    { type: "email", message: "Incorrect format. Please add a correct email." },
                  ]}
                >
                  <Input
                    prefix={<FaEnvelope className="w-4 h-4 !text-gray-100" />}
                    placeholder="Email"
                    size="large"
                    className="!rounded-xl !bg-white/5 !border-white/10 !text-gray-100 placeholder:!text-gray-100 hover:!border-white/20 focus:!border-white/30"
                  />
                </Form.Item>
                <Form.Item
                  name="password"
                  className="mb-3"
                  help={null}
                  rules={[
                    { required: true, message: "Password is empty. Please fill the input." },
                  ]}
                >
                  <Input.Password
                    prefix={<FaLock className="w-4 h-4 !text-gray-100" />}
                    placeholder="Password"
                    size="large"
                    className="!rounded-xl !bg-white/5 !border-white/10 !text-gray-100 placeholder:!text-gray-100 hover:!border-white/20 focus:!border-white/30"
                  />
                </Form.Item>
                {selectedRole === "admin" && (
                  <Form.Item
                    name="adminSecretKey"
                    help={null}
                    rules={[
                      {
                        required: true,
                        message: "Secret Key is empty or incorrect. Please fill the input.",
                      },
                    ]}
                  >
                    <Input.Password
                      prefix={<FaKey className="w-4 h-4 !text-gray-100" />}
                      placeholder="Admin Secret Key"
                      size="large"
                      className="!rounded-xl !bg-white/5 !border-white/10 !text-gray-100 placeholder:!text-gray-100 hover:!border-white/20 focus:!border-white/30"
                    />
                  </Form.Item>
                )}
                <Form.Item>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={loading}
                    block
                    size="large"
                    className="!bg-[#17493E] !text-gray-100 font-['Poppins'] !font-semibold !outline-0 !border-0"
                  >
                    Register
                  </Button>
                </Form.Item>
                <Button
                  type="link"
                  onClick={handleBackToRole}
                  block
                  className="!text-[#17493E] flex items-center justify-center gap-1"
                >
                  <FaArrowLeft className="w-4 h-4" /> Change Role
                </Button>
              </Form>
            </TabPane>
          </Tabs>
        )}
      </Card>
    </motion.div>
  );

  // --- MAIN RENDER ---
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#000000] via-[#203A31] to-[#17493E] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-blue-500/20 to-transparent rounded-full blur-3xl animate-pulse"></div>
        <div
          className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-to-tl from-pink-500/20 to-transparent rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "1s" }}
        ></div>
      </div>

      <div className="w-full max-w-5xl relative z-10">
        {/* Nuclear CSS to ensure NO inline error text ever shows underneath inputs */}
        <style>
          {`
            .ant-form-item-explain, 
            .ant-form-item-extra {
              display: none !important;
            }
            .ant-form-item-has-error .ant-input,
            .ant-form-item-has-error .ant-input-affix-wrapper {
              border-color: rgba(255, 255, 255, 0.1) !important;
              box-shadow: none !important;
            }
          `}
        </style>

        {/* Header - Only shows on role selection */}
        {authStep === "role" && (
          <div className="text-center mb-12 px-4">
            <motion.h1 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-white/70 mb-4 text-4xl md:text-6xl passero-one drop-shadow-[0_10px_20px_rgba(255,255,255,0.15)] tracking-[0.1em] leading-tight"
            >
              MONITORHUB
            </motion.h1>
            <motion.h2 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.8 }}
              className="text-white/90 mb-3 text-3xl md:text-5xl passero-one tracking-wide"
            >
              Workplace Management System
            </motion.h2>
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.8 }}
              className="text-[#DAF4E9]/70 text-sm md:text-base font-light tracking-[0.2em] uppercase"
            >
              Secure, Modern & Efficient Access Portal
            </motion.p>
          </div>
        )}

        {/* Conditional Rendering with Framer Motion AnimatePresence */}
        <AnimatePresence mode="wait">
          {authStep === "role" && renderRoleSelection()}
          {authStep === "form" && renderAuthForm()}
        </AnimatePresence>
      </div>
    </div>
  );
}
