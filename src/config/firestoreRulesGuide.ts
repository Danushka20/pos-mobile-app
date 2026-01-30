/**
 * Firebase Firestore Security Rules Implementation Guide
 * 
 * This file contains code examples and references for implementing
 * proper security rules in your Firestore database.
 */

// ============================================
// 1. DEVELOPMENT SETUP (Current)
// ============================================

export const DEVELOPMENT_FIRESTORE_RULES = `
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow all reads and writes for development
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
`;

// ============================================
// 2. PRODUCTION SETUP (When Authentication is Ready)
// ============================================

export const PRODUCTION_FIRESTORE_RULES = `
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function isOwner(userId) {
      return request.auth.uid == userId;
    }
    
    // Subjects - authenticated users only
    match /subjects/{document=**} {
      allow read, write: if isAuthenticated();
    }
    
    // Study Sessions - authenticated users only
    match /studySessions/{document=**} {
      allow read, write: if isAuthenticated();
    }
    
    // Daily Targets - authenticated users only
    match /dailyTargets/{document=**} {
      allow read, write: if isAuthenticated();
    }
    
    // Marks - authenticated users only
    match /marks/{document=**} {
      allow read, write: if isAuthenticated();
    }
    
    // User-specific data (recommended structure for production)
    match /users/{userId} {
      allow read, write: if isOwner(userId);
      
      match /subjects/{document=**} {
        allow read, write: if isOwner(userId);
      }
      
      match /studySessions/{document=**} {
        allow read, write: if isOwner(userId);
      }
      
      match /dailyTargets/{document=**} {
        allow read, write: if isOwner(userId);
      }
      
      match /marks/{document=**} {
        allow read, write: if isOwner(userId);
      }
    }
  }
}
`;

// ============================================
// 3. FIRESTORE COLLECTIONS STRUCTURE
// ============================================

export interface FirestoreCollections {
  // For Development (Flat structure)
  subjects: {
    id: string;
    name: string;
    totalMarks: number;
    averageMark: number;
    totalAttempts: number;
    lessonsCompleted: number;
    totalLessons: number;
    weakAreas: string[];
    strongAreas: string[];
    percentage: number;
    createdAt: Date;
    updatedAt: Date;
  };
  
  studySessions: {
    id: string;
    subject: string;
    duration: number; // minutes
    date: Date;
    notes?: string;
    completed: boolean;
    createdAt: Date;
  };
  
  dailyTargets: {
    id: string;
    date: string;
    targetHours: number;
    subject: string;
    notes: string;
    createdAt: Date;
    updatedAt: Date;
  };
  
  marks: {
    id: string;
    subject: string;
    mark: number;
    totalMarks: number;
    date: Date;
    notes?: string;
    createdAt: Date;
  };
}

// ============================================
// 4. SETUP INSTRUCTIONS
// ============================================

export const SETUP_INSTRUCTIONS = `
FIRESTORE SECURITY RULES SETUP

Step 1: Open Firebase Console
  → https://console.firebase.google.com/
  → Select project: sky-study-709ba

Step 2: Navigate to Firestore Database
  → Click "Firestore Database" in left sidebar
  → Click "Rules" tab at the top

Step 3: Apply Development Rules (Current)
  → Select all existing text (Ctrl+A)
  → Paste the DEVELOPMENT rules below
  → Click "Publish"

Step 4: Verify Success
  → You should see: "Rules published successfully"
  → Your app can now read/write to Firestore

Step 5: Later - Implement Authentication
  → Add Firebase Auth to your app
  → Create user accounts
  → Switch to PRODUCTION rules for security

DEVELOPMENT RULES TO COPY:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;

// ============================================
// 5. TESTING RULES IN FIREBASE CONSOLE
// ============================================

export const TEST_RULES = `
HOW TO TEST FIRESTORE RULES

In Firebase Console Rules Editor:

1. Find "Simulator" section at the bottom
2. Set Request Type: "Read" or "Write"
3. Set Location: "/subjects/test"
4. Set Authentication: 
   - "Signed in" for authenticated tests
   - Leave empty for anonymous
5. Click "Run"

Expected Results:
  - Development rules: ✅ Allowed (for all cases)
  - Production rules: ✅ Allowed (when signed in)
  - Production rules: ❌ Denied (when not signed in)
`;

// ============================================
// 6. COMMON ERRORS & SOLUTIONS
// ============================================

export const TROUBLESHOOTING = {
  error_missing_permissions: {
    message: "Missing or insufficient permissions",
    causes: [
      "User is not authenticated",
      "Firestore rules don't allow this operation",
      "User doesn't have permission for this document"
    ],
    solutions: [
      "1. Check if rules match your authentication status",
      "2. For development: Use unrestricted rules above",
      "3. Verify collection name matches your code",
      "4. Publish rules (they don't auto-update)"
    ]
  },
  
  error_permission_denied: {
    message: "Permission denied",
    causes: [
      "Firestore rules explicitly deny access",
      "Authentication token is expired",
      "User ID doesn't match expected format"
    ],
    solutions: [
      "1. Review your Firestore rules",
      "2. Check authentication status in your app",
      "3. For development: Use unrestricted rules",
      "4. Wait a moment for rules to publish"
    ]
  },
  
  error_document_not_found: {
    message: "Document not found",
    causes: [
      "Document doesn't exist in Firestore",
      "Querying wrong collection"
    ],
    solutions: [
      "1. Create a test document first",
      "2. Check collection name spelling",
      "3. Verify document ID is correct"
    ]
  }
};

// ============================================
// 7. NEXT STEPS FOR YOUR APP
// ============================================

export const NEXT_STEPS = `
ROADMAP FOR FIRESTORE INTEGRATION

✅ DONE:
  - Created dailyTargets collection functions
  - Integrated Firestore with DailyTargetScreen
  - Fixed Firebase config initialization

📋 NOW - Set Firestore Rules:
  1. Copy DEVELOPMENT rules above
  2. Go to Firebase Console
  3. Paste in Firestore Rules editor
  4. Click Publish
  5. Test the app

🚀 NEXT - Add Authentication (Later):
  1. Implement Firebase Auth in App.tsx
  2. Create login/signup screens
  3. Store user IDs with documents
  4. Switch to PRODUCTION rules
  5. Secure user data per-user

🔐 SECURITY BEST PRACTICES:
  1. Never leave development rules in production
  2. Always require authentication for real apps
  3. Use user IDs to separate data
  4. Test rules with different users
  5. Regularly audit Firestore data
`;
