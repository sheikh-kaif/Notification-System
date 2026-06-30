# 🔄 Login System Flow Diagram

## Authentication Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    User Arrives at App                          │
└────────────────────────────┬────────────────────────────────────┘
                             │
                    Is Token in localStorage?
                    /                    \
                  YES                     NO
                  │                       │
        ┌─────────▼──────┐      ┌────────▼──────────┐
        │  Verify Token  │      │  Redirect to      │
        │  with Backend  │      │  Login Page       │
        └────────┬───────┘      └───────────────────┘
                 │
         ┌───────┴────────┐
         │                │
    ✓ Valid         ✗ Invalid/Expired
    │              │
    ▼              ▼
┌──────────┐  ┌──────────────┐
│ Dashboard│  │ Clear Token  │
│   View   │  │ Redirect to  │
└──────────┘  │ Login Page   │
              └──────────────┘
```

## Registration Flow

```
┌─────────────────────────────┐
│  User Clicks "Sign Up"      │
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│  Navigate to Register Page  │
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│  Fill Form:                 │
│  - Email (must be unique)   │
│  - Username (min 3 chars)   │
│  - Password (min 6 chars)   │
│  - Confirm Password         │
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│  Client-side Validation     │
│  (format, length, match)    │
└─────────┬───────────────────┘
          │
      ✓ Valid
      │
      ▼
┌─────────────────────────────┐
│  Send to Backend            │
│  POST /api/auth/register    │
└─────────┬───────────────────┘
          │
      ┌───┴────────────────┐
      │                    │
    ✓ Success        ✗ Error
    │              (Email/Username taken)
    ▼              │
┌──────────────┐  ▼
│Store Token   │ ┌──────────────┐
│in localStorage
│              │ │Show Error Msg│
└──────┬───────┘ │ Ask to retry │
       │         └──────────────┘
       ▼
┌──────────────┐
│Redirect to   │
│Dashboard     │
└──────────────┘
```

## Login Flow

```
┌──────────────────────────────┐
│  User Enters Credentials     │
│  - Email                     │
│  - Password                  │
└────────────┬─────────────────┘
             │
             ▼
┌──────────────────────────────┐
│  Client-side Validation      │
│  (format, required fields)   │
└────────────┬─────────────────┘
             │
      ┌──────┴──────────┐
      │                 │
   ✓ Valid        ✗ Invalid
   │              │
   ▼              ▼
┌─────────┐  ┌──────────────┐
│Send to  │  │Show Error    │
│Backend  │  │Message       │
└────┬────┘  └──────────────┘
     │
     ▼
POST /api/auth/login
     │
     ├──────────────────────────┐
     │                          │
┌────▼─────────┐        ┌──────▼───────────┐
│ ✓ Success    │        │ ✗ Failure        │
├──────────────┤        ├──────────────────┤
│ 1. Get Token │        │ 1. Show Error    │
│ 2. Store JWT │        │    (Invalid      │
│ 3. Store User│        │     Credentials) │
│ 4. Redirect  │        │ 2. Clear inputs  │
│    to        │        │ 3. Ask to retry  │
│    Dashboard │        │    or signup     │
└──────────────┘        └──────────────────┘
```

## Dashboard & Socket Connection

```
┌─────────────────────────────────────────┐
│  User is now Authenticated              │
│  (Token in localStorage)                │
└────────────────┬────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│  Initialize Socket.io Connection        │
│  - Send token in auth                   │
│  - Verify token on backend              │
└────────────────┬────────────────────────┘
                 │
         ┌───────┴──────────┐
         │                  │
    ✓ Connected      ✗ Auth Failed
    │              │
    ▼              ▼
┌──────────────┐ ┌─────────────┐
│Show Status   │ │ Clear Token │
│"Connected"   │ │ Redirect to │
└──────┬───────┘ │ Login Page  │
       │         └─────────────┘
       ▼
┌──────────────────────────────┐
│  Ready for Real-time         │
│  - Send Notifications        │
│  - Receive Notifications     │
│  - View Online Users         │
│  - Live Status Updates       │
└──────────────────────────────┘
```

## Component Communication Map

```
                          ┌─────────────────────┐
                          │   React Router      │
                          └──────────┬──────────┘
                                     │
            ┌────────────────────────┼──────────────────────┐
            │                        │                      │
        ┌───▼────────┐      ┌───────▼────────┐      ┌─────▼──────┐
        │   Login     │      │  Register      │      │ Dashboard  │
        │  Component  │      │  Component     │      │ Component  │
        └───┬────────┘      └────────┬────────┘      └─────┬──────┘
            │                        │                    │
            │                   ┌────┴──────┐             │
            │                   │            │             │
            └───┬───────────────┼────┬───────┴─────────────┘
                │               │    │
                ▼               ▼    ▼
        ┌──────────────────────────────────────┐
        │     AuthContext Provider             │
        │  (State: user, token, loading)       │
        └──────────────────────────────────────┘
                    │
        ┌───────────┼────────────┐
        │           │            │
        ▼           ▼            ▼
┌──────────┐  ┌────────┐  ┌──────────────┐
│ Navbar   │  │ Protect│  │ Socket.io    │
│Component │  │ Route  │  │ Connection   │
└──────────┘  └────────┘  └──────────────┘
        │           │            │
        └───────────┼────────────┘
                    │
                    ▼
        ┌──────────────────────┐
        │  Authenticated State │
        │  Dashboard Features  │
        └──────────────────────┘
```

## Data Flow for Notifications

```
User A Dashboard              Backend Socket.io            User B Dashboard
        │                             │                              │
        ├─ Send Notification ───────→ │                              │
        │  (senderId, targetUserId,   │                              │
        │   message)                  │                              │
        │                             ├─ Lookup targetUserId ────→  │
        │                             │                             │
        │                             │   ← Emit receive-notification
        │                             │                             │
        │                             │   Show notification in     │
        │                             │   history + real-time      │
        │                             │   toast/badge              │
```

## Security Verification Points

```
User Input
    │
    ▼
Client-side Validation
    │ (email format, password length, etc.)
    │
    ▼
Send to Backend
    │
    ▼
Server-side Validation
    │ (email exists?, password matches?, username unique?)
    │
    ▼
Hash & Store / Verify
    │ (bcrypt hashing, password comparison)
    │
    ▼
Generate JWT Token
    │ (if login success)
    │
    ▼
Return Token to Client
    │
    ▼
Store in localStorage
    │
    ▼
Use for Future Requests
    │ (attached to Authorization header)
    │
    ▼
Backend Verifies Token
    │ (on every protected request)
    │
    ▼
Grant/Deny Access
```

---

**This diagram shows the complete authentication and real-time notification flow! 🔐**
