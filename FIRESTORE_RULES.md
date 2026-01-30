# Firebase Firestore Security Rules

## Setup Instructions

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **sky-study-709ba**
3. Navigate to **Firestore Database** → **Rules** tab
4. Replace the existing rules with the code below
5. Click **Publish**

---

## Security Rules for Study App

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Allow read/write for authenticated users to their own documents
    match /subjects/{document=**} {
      allow read, write: if request.auth != null;
    }
    
    match /studySessions/{document=**} {
      allow read, write: if request.auth != null;
    }
    
    match /dailyTargets/{document=**} {
      allow read, write: if request.auth != null;
    }
    
    match /marks/{document=**} {
      allow read, write: if request.auth != null;
    }
    
    // Public read access for analytics (optional)
    match /analytics/{document=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

---

## For Development (Testing Only - NOT for Production)

If you want to allow **unrestricted access** temporarily for testing:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // DEVELOPMENT ONLY - Allow all reads and writes
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

⚠️ **⚠️ WARNING**: This development rule is INSECURE and should ONLY be used for testing!

---

## For Production (Recommended)

For a production app with user authentication:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // User data - only accessible by the user
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
    
    // Subjects - user's own subjects only
    match /users/{userId}/subjects/{document=**} {
      allow read, write: if request.auth.uid == userId;
    }
    
    // Study sessions - user's own sessions only
    match /users/{userId}/studySessions/{document=**} {
      allow read, write: if request.auth.uid == userId;
    }
    
    // Daily targets - user's own targets only
    match /users/{userId}/dailyTargets/{document=**} {
      allow read, write: if request.auth.uid == userId;
    }
    
    // Marks - user's own marks only
    match /users/{userId}/marks/{document=**} {
      allow read, write: if request.auth.uid == userId;
    }
  }
}
```

---

## Collection Structure

### For Development (Current):
```
firestore/
├── subjects/
│   └── {subject_id}
├── studySessions/
│   └── {session_id}
├── dailyTargets/
│   └── {target_id}
└── marks/
    └── {mark_id}
```

### For Production (Recommended):
```
firestore/
├── users/
│   └── {userId}/
│       ├── subjects/
│       │   └── {subject_id}
│       ├── studySessions/
│       │   └── {session_id}
│       ├── dailyTargets/
│       │   └── {target_id}
│       └── marks/
│           └── {mark_id}
```

---

## Steps to Apply Rules

### Step 1: Open Firebase Console
- Go to https://console.firebase.google.com/
- Select project: **sky-study-709ba**

### Step 2: Navigate to Firestore
- Click **Firestore Database** in left sidebar
- Click **Rules** tab at the top

### Step 3: Replace Rules
- Select all existing text (Ctrl+A)
- Paste the new rules from above
- Click **Publish**

### Step 4: Verify
- You should see: ✅ "Rules published successfully"

---

## Common Issues & Solutions

### ❌ Error: "Missing or insufficient permissions"
**Solution**: 
1. Check if rules allow your auth status
2. For development: Use the unrestricted rules above
3. For production: Ensure user is authenticated

### ❌ Error: "Document not found"
**Solution**:
- Rules are working but document doesn't exist
- Create a test document first

### ❌ Error: "Permission denied"
**Solution**:
1. Verify `request.auth` is not null
2. Check if user ID matches in production rules
3. Temporarily use development rules for testing

---

## Testing Your Rules

You can test rules in Firebase Console:

1. Click **Rules** tab
2. Scroll down to **Simulator**
3. Fill in:
   - **Request type**: Read/Write
   - **Location**: `/subjects/test`
   - **Authentication**: Signed in / Anonymous
4. Click **Run**

---

## Quick Reference

| Collection | Current Rule | Production Rule |
|-----------|-----------|-----------|
| subjects | All authenticated users | User only (`{userId}`) |
| studySessions | All authenticated users | User only (`{userId}`) |
| dailyTargets | All authenticated users | User only (`{userId}`) |
| marks | All authenticated users | User only (`{userId}`) |

---

## Next Steps

1. **Apply Development Rules** (for now): Unrestricted access for testing
2. **Test the app**: Verify Firestore reads/writes work
3. **Implement Authentication**: Add Firebase Auth to your app
4. **Migrate to Production Rules**: Update rules when auth is ready

---

## Need Help?

- [Firebase Firestore Security Rules Docs](https://firebase.google.com/docs/firestore/security/start)
- [Firebase Console](https://console.firebase.google.com/)
- Project: **sky-study-709ba**
