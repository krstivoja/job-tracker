# Job Tracker

A Chrome extension that helps job seekers track their applications and prevents duplicate submissions by integrating with Google Sheets as a backend database.

## Demo

[![Watch the demo](https://img.youtube.com/vi/g7FvnvedE44/maxresdefault.jpg)](https://youtu.be/g7FvnvedE44)

## Screenshots

![Extension Popup](screenshoot-1.png)
![Google Sheet Backend](screenshoot-2.png)

## Features

- **Quick Application Logging** - Record job applications with company, role, status, and notes in one click
- **Automatic URL Capture** - Automatically detects and saves the current job posting URL
- **Duplicate Detection** - Alerts you when visiting a job page you've already applied to
- **Google Sheets Backend** - All your data stored in a spreadsheet you control
- **Smart URL Matching** - Handles tracking parameters (UTM, fbclid, etc.) and normalizes URLs
- **Offline Support** - Local caching means alerts work even without internet
- **Privacy-Focused** - Your data stays in your own Google Sheet

## Installation

### 1. Set Up Google Sheets Backend

1. Create a new Google Sheet
2. Open **Extensions > Apps Script**
3. Copy the contents of `Google Sheet Script.gs` into the script editor
4. Update the `SECRET` constant with your own API key
5. Click **Deploy > New deployment**
6. Select **Web app** as the deployment type
7. Set "Execute as" to **Me** and "Who has access" to **Anyone**
8. Click **Deploy** and copy the Web App URL

### 2. Configure the Extension

1. Open `job-tracker-extension/config.js`
2. Update the configuration:
   ```javascript
   const CONFIG = {
     SHEETS_WEBAPP_URL: "YOUR_GOOGLE_SHEETS_WEB_APP_URL",
     API_KEY: "YOUR_SECRET_API_KEY",
     // ... other settings
   };
   ```

### 3. Install the Chrome Extension

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked**
4. Select the `job-tracker-extension` folder
5. The extension icon should appear in your toolbar

## Usage

### Logging a Job Application

1. Navigate to a job posting page
2. Click the Job Tracker extension icon
3. Fill in the company name and role (required)
4. Select the application status
5. Add any optional notes
6. Click **Submit**

### Duplicate Detection

When you visit a job posting URL that's already in your tracker, you'll see an alert showing:
- Company name
- Role you applied for
- Date of application

### Syncing Data

- Data syncs automatically every 12 hours
- Click the **Sync** button in the popup to manually refresh

## Configuration Options

In `config.js`, you can customize:

| Option | Default | Description |
|--------|---------|-------------|
| `DEFAULT_SYNC_HOURS` | 12 | How often to sync with Google Sheets |
| `DEFAULT_ALERT_MODE` | "toast" | Notification style: "toast" or "alert" |
| `DEFAULT_MATCH_MODE` | "normalized" | URL matching: "normalized", "exact", or "domain" |

## Project Structure

```
job-tracker/
├── job-tracker-extension/
│   ├── manifest.json       # Chrome extension manifest
│   ├── popup.html          # Extension popup UI
│   ├── popup.js            # Popup logic
│   ├── service_worker.js   # Background sync & caching
│   ├── content_script.js   # Page injection for alerts
│   ├── config.js           # Configuration settings
│   └── toast.css           # Toast notification styles
└── Google Sheet Script.gs  # Google Apps Script backend
```

## Data Schema

Each job application record contains:

| Field | Description |
|-------|-------------|
| Date | Timestamp when the application was logged |
| Company | Organization name |
| Role | Job title/position |
| URL | Job posting URL |
| Notes | Custom notes (optional) |
| Status | Applied, Rejected, Ghosted, or Failed interview |

## Tech Stack

- **Frontend**: Chrome Extension (Manifest V3), Vanilla JavaScript, HTML/CSS
- **Backend**: Google Apps Script, Google Sheets
- **Storage**: Chrome Storage API for local caching

## License

MIT
