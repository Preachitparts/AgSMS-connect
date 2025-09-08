# **App Name**: AgSMS Connect

## Core Features:

- Hubtel API Configuration: Admin enters and securely stores Hubtel API credentials (Client ID, Client Secret, Sender ID) with toggleable password visibility. Credentials are required to send messages. LLM tool helps user decide if the data they entered looks correct. Store encrypted data in local storage. Warn that this should only be done on secure devices.
- Single SMS Broadcast: Allows admin to send individual SMS messages to a single phone number.
- Bulk SMS Broadcast: Enables admin to send SMS messages to a predefined group or list of contacts. The UI will allow the user to specify which list to send to. Limit to sending 100 SMS at a time (for the MVP).
- Manual SMS Input: Permits admin to manually input one or more phone numbers (comma-separated) to send SMS messages.
- Delivery Reports: Keeps a log of message sending history (dates, users, number of sent messages etc). This feature can be simplified for the MVP: Simply store logs in localstorage.
- Modern Login: The system comes with modern and secure login page to protect unauthorized access.

## Style Guidelines:

- Primary color: Deep Purple (#6750A4) to convey a sense of reliability and sophistication.
- Background color: Light Lavender (#E8DEF8), offering a soft, muted backdrop that complements the primary color.
- Accent color: Vivid Magenta (#E304C8), drawing attention to calls to action and important notifications.
- Body and headline font: 'PT Sans' sans-serif, for headlines or body text.
- Note: currently only Google Fonts are supported.
- Simple, clear icons for navigation and actions, using a consistent line style.
- Clean, card-based layout with intuitive navigation and clear hierarchy.
- Subtle transitions and animations to enhance user experience.