import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Lock,
  Network,
  CheckSquare,
  Settings,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginType, setLoginType] = useState("password");
  const [localError, setLocalError] = useState("");

  const { login, loading, error } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!username || !password) {
      setLocalError("Please fill all fields");
      return;
    }

    try {
      await login(username, "", password);
      navigate("/dashboard");
    } catch (err) {
      setLocalError(error || "Login failed");
    }
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="w-full max-w-5xl h-[650px] rounded-3xl overflow-hidden shadow-2xl flex">

        {/* LEFT PANEL */}
        <div className="w-1/2 bg-[#232323] text-white flex items-center justify-center px-8">
          <div className="w-full max-w-md">

            <h1 className="text-2xl font-semibold mb-2">
              Sign in
            </h1>

            <p className="text-gray-300 text-sm mb-8">
              To access{" "}
              <span className="text-blue-500 font-medium">
                SCMS
              </span>{" "}
              — Supply Chain Management System
            </p>

            {/* Login Type */}
            <div className="flex gap-8 mb-8">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  checked={loginType === "password"}
                  onChange={() => setLoginType("password")}
                />
                Password Based
              </label>

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  checked={loginType === "otp"}
                  onChange={() => setLoginType("otp")}
                />
                OTP Based
              </label>
            </div>

            {(localError || error) && (
              <div className="bg-red-500/20 border border-red-500 rounded-lg p-3 mb-4 text-red-300 text-sm">
                {localError || error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* Username */}
              <div className="mb-6">
                <label className="block text-gray-300 text-xs uppercase mb-2">
                  Username / Employee ID
                </label>

                <div className="flex border border-gray-600 bg-[#2b2b2b] rounded-xl overflow-hidden">
                  <div className="w-16 bg-[#333333] flex items-center justify-center">
                    <User size={18} />
                  </div>

                  <input
                    type="text"
                    placeholder="e.g. TRP-ROG-2301"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="flex-1 px-5 py-4 text-base text-white bg-transparent outline-none placeholder:text-gray-400"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="mb-3">
                <label className="block text-gray-300 text-xs uppercase mb-2">
                  Password
                </label>

                <div className="flex border border-gray-600 bg-[#2b2b2b] rounded-xl overflow-hidden">
                  <div className="w-16 bg-[#333333] flex items-center justify-center">
                    <Lock size={18} />
                  </div>

                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="flex-1 px-5 py-4 text-base text-white bg-transparent outline-none placeholder:text-gray-400"
                  />
                </div>
              </div>

              <div className="text-right mb-8">
                <button
                  type="button"
                  className="text-blue-500 text-xs hover:text-blue-400"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full border border-gray-600 rounded-xl py-4 text-base font-medium hover:bg-white hover:text-black transition"
              >
                {loading ? "Signing In..." : "Sign In"}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-gray-400 text-xs mb-3">New to SCMS?</p>
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="w-full border border-blue-500 text-blue-400 rounded-xl py-4 text-base font-medium hover:bg-blue-500 hover:text-white transition"
              >
                Register New Account
              </button>
            </div>

            <hr className="my-8 border-gray-700" />

            <p className="text-center text-gray-400 text-xs">
              Last updated 05 May 2025, Tuesday. NIC Tripura, 2019 —
              Govt. of India
            </p>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="w-1/2 bg-[#173F8A] text-white flex items-center justify-center relative overflow-hidden">

          {/* Background Icons */}
          <Settings
            size={60}
            className="absolute top-16 left-12 opacity-10"
          />

          <Settings
            size={70}
            className="absolute top-10 right-12 opacity-10"
          />

          <Settings
            size={60}
            className="absolute bottom-10 right-12 opacity-10"
          />

          <div className="text-center w-full max-w-md">

            <div className="w-24 h-24 bg-white/10 rounded-2xl mx-auto flex items-center justify-center mb-6">
              <Network size={40} />
            </div>

            <h1 className="text-5xl font-bold mb-4">
              SCMS
            </h1>

            <p className="text-xl text-gray-200 mb-8">
              Supply Chain Management System
              <br />
              Govt. of Tripura
            </p>

            <div className="space-y-5 text-left">
              {[
                "End-to-end supply tracking",
                "Warehouse & inventory control",
                "Vendor & employee management",
                "Reports & audit trails",
                "Role-based access control",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 border-b border-white/20 pb-3"
                >
                  <CheckSquare size={16} />
                  <span className="text-base">
                    {item}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-10 text-gray-300 text-sm">
              NIC Tripura — v2.4.1 — Secure Portal
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default Login;