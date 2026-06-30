// import React from "react";
import socket from "../socket";

const AssignId = ({ userId, setUserId, notifications }) => {
  const connectUser = (e) => {
    e.preventDefault();

    socket.emit("register-user", userId);

    alert("Connected");
  };

  return (
    <div className="border-2 border-gray-300 rounded-lg p-6 bg-white shadow-md">
      <h2 className="text-xl font-bold mb-6 text-gray-800">
        Assign Your Current User ID
      </h2>

      <form onSubmit={connectUser} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Your User ID
          </label>
          <input
            type="text"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="w-full bg-white border-2 border-gray-300 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            placeholder="Enter your unique ID"
          />
          <p className="text-xs text-gray-500 mt-1">
            This ID uniquely identifies you in the system
          </p>
        </div>

        <button 
          type="submit"
          className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg font-semibold transition duration-200"
        >
          Connect to Live Stream
        </button>
      </form>

      <div className="mt-6 border-t-2 border-gray-200 pt-6">
        <h3 className="font-bold text-gray-800 mb-3">Recent Messages</h3>
        <div className="max-h-48 overflow-y-auto space-y-3">
          {notifications.length === 0 ? (
            <p className="text-gray-500 text-sm italic">No messages yet</p>
          ) : (
            notifications.map((note, index) => (
              <div 
                key={index}
                className="bg-gray-50 border-l-4 border-blue-500 p-3 rounded text-sm"
              >
                <p className="font-semibold text-gray-700">
                  From: <span className="text-blue-600">{note.senderId}</span>
                </p>
                <p className="text-gray-600 mt-1">{note.message}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default AssignId;
