import { useState } from "react";

const SendNotification = ({ userId, onSend }) => {
  const [targetUserId, setTargetUserId] = useState("");
  const [message, setMessage] = useState("");

  const sendMessage = (e) => {
    e.preventDefault();

    if (!userId) {
      alert("❌ Please set your User ID first!");
      return;
    }

    if (!targetUserId.trim()) {
      alert("❌ Please enter the target user ID");
      return;
    }

    if (!message.trim()) {
      alert("❌ Please enter a message");
      return;
    }

    // Call parent handler
    onSend(targetUserId, message);

    // Clear form
    setMessage("");
    setTargetUserId("");
  };

  return (
    <form onSubmit={sendMessage} className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          📍 Target User ID
        </label>
        <input
          type="text"
          placeholder="Enter recipient's user ID"
          value={targetUserId}
          onChange={(e) => setTargetUserId(e.target.value)}
          className="w-full bg-white border-2 border-gray-300 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 transition"
        />
        <p className="text-xs text-gray-500 mt-1">
          Get this ID from the person you want to message
        </p>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          💬 Message
        </label>
        <textarea
          className="w-full bg-white border-2 border-gray-300 p-3 rounded-lg h-24 resize-none focus:outline-none focus:ring-2 focus:ring-green-500 transition"
          placeholder="Enter your message here..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        ></textarea>
        <p className="text-xs text-gray-500 mt-1">
          {message.length} characters
        </p>
      </div>

      <button
        type="submit"
        className="w-full bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-lg font-semibold transition duration-200 flex items-center justify-center gap-2"
      >
        <span>📤</span> Send Message
      </button>
    </form>
  );
};

export default SendNotification;
