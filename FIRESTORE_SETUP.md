# Firestore Security Rules - Quick Setup Guide

## 🚀 QUICK START (2 Minutes)

### Step 1: Copy the Rules
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

### Step 2: Apply to Firebase
1. Go to: https://console.firebase.google.com/
2. Select project: **sky-study-709ba**
3. Click: **Firestore Database** → **Rules** tab
4. Select all text (Ctrl+A)
5. Paste the rules above
6. Click: **Publish**

### Step 3: Verify
You should see: ✅ **"Rules published successfully"**

---

## ✅ Development Rules (Current Setup)

**What it does:** Allows ANYONE to read/write to ANY document

**Use case:** Testing and development only

**Security:** ⚠️ INSECURE - Do NOT use in production!

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

---

## 🔐 Production Rules (Later)

Once you add user authentication, use these rules:

**What it does:** Only authenticated users can read/write their own data

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    function isAuthenticated() {
      return request.auth != null;
    }
    
    match /subjects/{document=**} {
      allow read, write: if isAuthenticated();
    }
    
    match /studySessions/{document=**} {
      allow read, write: if isAuthenticated();
    }
    
    match /dailyTargets/{document=**} {
      allow read, write: if isAuthenticated();
    }
    
    match /marks/{document=**} {
      allow read, write: if isAuthenticated();
    }
  }
}
```

---

## 🔧 Your Project Details

| Property | Value |
|----------|-------|
| **Project ID** | sky-study-709ba |
| **Firebase URL** | https://console.firebase.google.com/ |
| **Current Status** | Rules not yet applied |
| **Collections** | subjects, studySessions, dailyTargets, marks |

---

## 📝 Collections Overview

### subjects
```json
{
  "id": "auto-generated",
  "name": "Mathematics",
  "totalMarks": 500,
  "averageMark": 85,
  "totalAttempts": 10,
  "lessonsCompleted": 25,
  "totalLessons": 50,
  "weakAreas": ["calculus"],
  "strongAreas": ["algebra"],
  "percentage": 85,
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

### studySessions
```json
{
  "id": "auto-generated",
  "subject": "Mathematics",
  "duration": 120,
  "date": "2025-11-07",
  "notes": "Completed chapters 1-5",
  "completed": true,
  "createdAt": "timestamp"
}
```

### dailyTargets
```json
{
  "id": "auto-generated",
  "date": "2025-11-07",
  "targetHours": 8,
  "subject": "Mathematics",
  "notes": "Morning session",
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

### marks
```json
{
  "id": "auto-generated",
  "subject": "Mathematics",
  "mark": 85,
  "totalMarks": 100,
  "date": "2025-11-07",
  "notes": "Quiz 1",
  "createdAt": "timestamp"
}
```

---

## ❓ Common Questions

### Q: Will my data be secure with development rules?
**A:** No. Development rules allow ANYONE to access your data. Use only for testing.

### Q: When should I switch to production rules?
**A:** After implementing user authentication in your app.

### Q: Do rules take effect immediately?
**A:** No, there's usually a 1-2 second delay after publishing.

### Q: Can I test rules before publishing?
**A:** Yes! Use the Simulator in the Rules editor at the bottom.

### Q: What if I get "Permission denied"?
**A:** Check that rules are published. Sometimes you need to refresh the app.

---

## 🔗 Helpful Links

- [Firebase Console](https://console.firebase.google.com/)
- [Firestore Security Rules Docs](https://firebase.google.com/docs/firestore/security/start)
- [Firebase Auth Setup](https://firebase.google.com/docs/auth/get-started)
- [Your Project](https://console.firebase.google.com/project/sky-study-709ba)

---

## ⚠️ IMPORTANT REMINDERS

1. **Development rules are NOT secure** - Anyone can access your data
2. **Publish rules** - They won't work until you click "Publish"
3. **Test the app** - After publishing, rebuild and test
4. **Add auth later** - Switch to production rules when ready
5. **Monitor Firestore** - Watch usage in Firebase Console

---

## 📂 Files Created

| File | Purpose |
|------|---------|
| `FIRESTORE_RULES.md` | Detailed documentation |
| `firestore.rules` | Rules file (copy to Firebase) |
| `firestoreRulesGuide.ts` | TypeScript reference guide |
| `FIRESTORE_SETUP.md` | This file |

---

## ✨ Next Steps

1. ✅ Copy development rules above
2. ✅ Go to Firebase Console
3. ✅ Apply rules to Firestore
4. ✅ Rebuild your app
5. ✅ Test adding daily targets
6. 🔜 Later: Add authentication and production rules

---

**Project:** Study App  
**Firebase Project:** sky-study-709ba  
**Last Updated:** November 7, 2025
