# Firestore Index Setup Guide

## Required Indexes for Daily Targets

### Index 1: dailyTargets Collection
**Collection ID:** `dailyTargets`

**Fields to Index:**
1. `gradeId` - Ascending
2. `date` - Descending

**Query Scope:** Collection

### How to Create the Index:

#### Method 1: Automatic (Recommended)
1. Run the app and navigate to Daily Target Screen
2. Check the Metro/React Native console logs
3. Look for an error message containing a Firebase Console URL
4. Click the URL - it will take you directly to Firebase Console with pre-filled index configuration
5. Click "Create Index" button
6. Wait 2-5 minutes for index to build

#### Method 2: Manual Creation
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project
3. Navigate to **Firestore Database** → **Indexes** tab
4. Click **Create Index**
5. Configure:
   - **Collection ID**: `dailyTargets`
   - **Fields**:
     - Field: `gradeId`, Order: `Ascending`
     - Field: `date`, Order: `Descending`
   - **Query Scope**: `Collection`
6. Click **Create**

### Index Status
The index typically takes 2-5 minutes to build. You'll see:
- 🟡 **Building** - Index is being created
- 🟢 **Enabled** - Index is ready to use

### What This Index Does
This composite index allows Firestore to efficiently query daily target records by:
- Filtering by `gradeId` (to get records for specific grade)
- Sorting by `date` in descending order (newest first)

Without this index, Firestore cannot perform the compound query with both filtering and ordering.

## Fallback Behavior
The app includes fallback logic:
- If index doesn't exist, it fetches data without ordering
- Sorts the data in JavaScript memory instead
- Shows a warning in console with the index creation URL

## Verification
After creating the index:
1. Restart the app
2. Navigate to Daily Target Screen
3. Check console - you should see: `✅ Loaded X daily target records`
4. No error messages should appear
