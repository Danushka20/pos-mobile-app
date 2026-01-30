# Firebase Firestore Setup Guide

## Overview
This study app now includes Firebase Firestore integration for cloud data storage. All your subjects and study sessions can be saved and synced across devices.

## Setup Steps

### 1. Create a Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add Project"
3. Enter your project name (e.g., "study-app")
4. Follow the setup wizard
5. Enable Google Analytics (optional)

### 2. Get Firebase Credentials
1. In Firebase Console, go to **Project Settings** (gear icon)
2. Scroll down to "Your apps" section
3. Look for your Android app
4. Copy all the credentials you see

### 3. Configure Firebase in Your App

#### Step 1: Update Firebase Config
Edit `src/config/firebaseConfig.ts` with your credentials:

```typescript
export const FIREBASE_CONFIG = {
  apiKey: 'YOUR_API_KEY_HERE',
  authDomain: 'YOUR_AUTH_DOMAIN_HERE',
  projectId: 'YOUR_PROJECT_ID_HERE',
  storageBucket: 'YOUR_STORAGE_BUCKET_HERE',
  messagingSenderId: 'YOUR_MESSAGING_SENDER_ID_HERE',
  appId: 'YOUR_APP_ID_HERE',
};
```

#### Step 2: For Android
1. Download your `google-services.json` from Firebase Console
2. Place it in `android/app/google-services.json`

#### Step 3: For iOS (if using iOS)
1. Download your `GoogleService-Info.plist` from Firebase Console
2. Add it to your Xcode project

### 4. Enable Firestore Database
1. In Firebase Console, go to **Firestore Database**
2. Click "Create Database"
3. Choose "Start in Test Mode" (for development)
   - ⚠️ Important: Change to Production Mode before deploying to production
4. Select your region
5. Click "Enable"

### 5. Test the Connection
Run your app:
```bash
npm run android
# or
npm run ios
```

Check the console logs - you should see:
```
✅ Firebase initialized successfully
```

## Available Functions

### Subject Management
- `addSubject()` - Add a new subject
- `getAllSubjects()` - Get all subjects
- `getSubjectById()` - Get a specific subject
- `updateSubject()` - Update subject details
- `deleteSubject()` - Delete a subject
- `listenToSubjects()` - Real-time listener for subjects

### Study Session Management
- `addStudySession()` - Add a study session
- `getAllStudySessions()` - Get all sessions
- `getSessionsBySubject()` - Get sessions for a specific subject
- `deleteStudySession()` - Delete a session
- `listenToStudySessions()` - Real-time listener for sessions

## Example Usage

### Add a Subject
```typescript
import { addSubject } from './src/services/firebaseService';

const newSubject = {
  name: 'Mathematics',
  totalMarks: 100,
  averageMark: 85,
  totalAttempts: 5,
  lessonsCompleted: 10,
  totalLessons: 15,
  weakAreas: ['Calculus'],
  strongAreas: ['Algebra', 'Geometry'],
  percentage: 85,
};

try {
  const subjectId = await addSubject(newSubject);
  console.log('Subject added with ID:', subjectId);
} catch (error) {
  console.error('Error adding subject:', error);
}
```

### Listen to Real-time Updates
```typescript
import { listenToSubjects } from './src/services/firebaseService';

useEffect(() => {
  const unsubscribe = listenToSubjects(
    (subjects) => {
      console.log('Subjects updated:', subjects);
      setSubjects(subjects);
    },
    (error) => {
      console.error('Error:', error);
    }
  );

  return () => unsubscribe();
}, []);
```

## Firestore Security Rules

For development (Test Mode):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.time < timestamp.date(2025, 1, 1);
    }
  }
}
```

For production (Locked Mode):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /subjects/{document=**} {
      allow read, write: if request.auth != null;
    }
    match /studySessions/{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## Troubleshooting

### Firebase Not Initializing
- Check that `google-services.json` is in the correct location
- Verify your Firebase credentials are correct
- Check console logs for specific error messages

### Firestore Queries Not Working
- Ensure Firestore Database is enabled
- Check that your security rules allow read/write
- Verify collection names match exactly

### Real-time Listeners Not Updating
- Make sure you're not unsubscribing immediately
- Check that data is actually being written to Firestore
- Look for errors in the console

## Useful Links
- [Firebase Documentation](https://firebase.google.com/docs)
- [React Native Firebase Guide](https://rnfirebase.io/)
- [Firestore Database Guide](https://firebase.google.com/docs/firestore)
