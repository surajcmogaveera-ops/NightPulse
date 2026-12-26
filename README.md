# 🌙 NightPulse
### AI-Powered Journey Safety & Smart Route Intelligence Platform

**Choose Your Route. Stay Connected. Get Home With a Plan.**

NightPulse is an AI-powered, privacy-first journey safety and smart mobility platform designed to help women, students, solo travellers, and everyday commuters make more informed travel decisions.

Unlike conventional navigation applications that primarily optimize distance and travel time, NightPulse introduces safety-aware route intelligence, vehicle verification, journey monitoring, emergency assistance, trusted contacts, and community-driven infrastructure intelligence.

Our mission is to transform personal journey safety into a proactive, transparent, and community-powered experience.

---

## 🚀 Project Overview

NightPulse brings multiple journey safety capabilities together in one intelligent platform.

The platform evaluates available route information using factors such as:

- Streetlight coverage.
- Nearby public facilities.
- Public transport accessibility.
- Community-reported infrastructure issues.
- Time-of-day context.
- Road activity indicators.
- Data freshness and confidence.

Users can compare alternative routes, understand the evidence behind route assessments, monitor journeys, verify vehicle information, and share relevant journey updates with trusted contacts.

NightPulse also creates a connection between community infrastructure reports and civic authorities, helping identify recurring public infrastructure problems.

**Our philosophy: Don't just show a route. Show the available evidence behind it.**

## 🎯 Problem Statement

Women travelling after dark and solo commuters often face challenges that conventional navigation applications do not adequately address.

Key problems include:

- Poorly illuminated and isolated roads.
- Limited visibility into local infrastructure conditions.
- Vehicle identity mismatches.
- Lack of continuous journey awareness.
- Delayed emergency communication.
- Fragmented personal safety applications.
- Limited community reporting and verification.
- Poor infrastructure maintenance feedback systems.
- Privacy concerns associated with location sharing.

Existing navigation systems primarily focus on reaching destinations efficiently rather than providing transparent, safety-related contextual information.

## 💡 Our Solution

NightPulse introduces a unified journey intelligence ecosystem that combines geospatial technology, AI-assisted insights, community reporting, and privacy-first monitoring.

The platform aims to help users:

1. Compare routes using available safety-related evidence.
2. Understand route intelligence scores and their confidence levels.
3. Record and verify vehicle information before boarding.
4. Monitor journeys through configurable check-ins.
5. Share journey information with trusted contacts.
6. Access emergency assistance workflows.
7. Report infrastructure problems.
8. Track community-reported infrastructure issues.
9. Explore relevant public facilities.
10. Understand local infrastructure conditions through interactive maps.

**Important:** NightPulse provides informational intelligence, not guaranteed safety. Its assessments depend on the availability, accuracy, and freshness of underlying data.

---

## ✨ Key Features

### 1. 🗺️ Smart Route Intelligence

An intelligent route-planning system that goes beyond conventional navigation.

Features:
- Multiple alternative route generation.
- Interactive map visualization.
- Route comparison.
- Distance and estimated travel time.
- Streetlight coverage indicators.
- Nearby public facilities.
- Public transport accessibility.
- Community report integration.
- Time-aware route context.
- Route intelligence score.
- Confidence and uncertainty indicators.
- Evidence-based route explanations.

### 2. 🚗 Vehicle Verification

A pre-boarding vehicle information verification workflow.

Features:
- Vehicle registration number entry.
- Vehicle category identification.
- Optional number plate OCR.
- Manual detail confirmation.
- Vehicle information comparison.
- Mismatch warnings.
- Verification history.
- Trusted-contact information sharing.

Official registration verification requires an authorized external data provider. OCR alone does not establish vehicle ownership or driver identity.

### 3. 🛡️ Journey Guardian

A journey monitoring system designed to provide greater journey awareness.

Features:
- Journey creation and tracking.
- Expected arrival time.
- Milestone-based check-ins.
- Arrival confirmation.
- Journey deviation awareness.
- Journey status updates.
- Journey history.
- Configurable notifications.
- Location-sharing controls.

### 4. 🚨 Emergency Assistance

A dedicated emergency communication workflow.

Features:
- SOS interface.
- Emergency contact management.
- Trusted-contact notifications.
- Optional location sharing.
- Last-known-location information.
- Emergency event timeline.
- Notification delivery status.
- Alert acknowledgment.
- Emergency event history.

NightPulse does not replace emergency services or guarantee emergency response.

### 5. 👥 Trusted Circle

A private network of people selected by the user.

Features:
- Add trusted contacts.
- Manage invitations.
- Configure sharing permissions.
- Share active journey information.
- Receive journey updates.
- Arrival notifications.
- Emergency notifications.
- Revoke sharing permissions.

### 6. 📍 Community Intelligence

A community-driven infrastructure reporting system.

Users can report:
- Broken streetlights.
- Poorly illuminated roads.
- Damaged footpaths.
- Infrastructure problems.
- Road obstructions.
- Public accessibility issues.
- Other relevant travel concerns.

Features:
- Location-based reporting.
- Image evidence.
- Report categorization.
- Duplicate detection.
- Community corroboration.
- Report moderation.
- Report status tracking.
- Geographic issue visualization.
- Report history.

Community corroboration is distinct from official verification.

### 7. 🏙️ Civic Infrastructure Intelligence

A dedicated infrastructure monitoring experience for authorized authorities.

Features:
- Infrastructure issue dashboard.
- Streetlight issue mapping.
- Geographic heatmaps.
- Issue prioritization.
- Report assignment.
- Maintenance tracking.
- Resolution evidence.
- Response-time analytics.
- Infrastructure trend analysis.

### 8. 🤖 NightPulse AI

An AI-powered journey intelligence assistant.

Potential capabilities:
- Natural language journey planning.
- Route assessment explanations.
- Community report summarization.
- AI-assisted report classification.
- Duplicate report detection.
- Infrastructure trend analysis.
- Contextual platform assistance.
- Multilingual interaction.
- Evidence-based insights.

Powered by Google Gemini when configured.

### 9. 📶 Offline Journey Resilience

Designed to support journeys with limited connectivity.

Features:
- Cached journey information.
- Offline route availability where cached.
- Last-known-location information.
- Queued check-ins.
- Queued reports.
- Synchronization when connectivity returns.
- Offline status indicators.
- Stale-data warnings.

Offline actions are not equivalent to successfully delivered emergency notifications.

### 10. 📊 Analytics & Insights

A comprehensive analytics experience.

Features:
- Journey activity.
- Route intelligence comparisons.
- Lighting coverage trends.
- Community reporting statistics.
- Infrastructure issue distribution.
- Report verification metrics.
- Resolution trends.
- Data freshness.
- Confidence distribution.

---

## 🌟 Innovative Features

NightPulse aims to introduce several advanced capabilities:

| Innovation | Description |
|---|---|
| Evidence-Based Routing | Route assessments supported by transparent evidence |
| Temporal Intelligence | Contextual analysis based on planned departure time |
| Confidence-Aware Scoring | Separate intelligence scores from data confidence |
| Infrastructure Digital Twin | Geographic infrastructure visualization |
| Journey Guardian | Configurable milestone-based journey monitoring |
| Offline Resilience | Cached information and queued synchronization |
| Community Trust Intelligence | Report corroboration and reliability indicators |
| AI Explainability | Understand why a route receives an assessment |
| Civic Feedback Loop | Connect infrastructure reports with maintenance workflows |
| Campus Safety Mode | Specialized experience for educational institutions |

## 🏗️ System Architecture

NightPulse follows a modular client-server architecture.

```text
                 NIGHTPULSE PLATFORM
                         |
              +----------+----------+
              |                     |
          FRONTEND                USERS
              |                     |
       React + TypeScript       Web Interface
              |
          REST APIs
              |
       Node.js + Express
              |
      +-------+--------+
      |       |        |
   ROUTING   AI     JOURNEY
   ENGINE  ENGINE   ENGINE
      |       |        |
      +-------+--------+
              |
         SUPABASE
              |
       PostgreSQL DB
              |
    +---------+----------+
    |         |          |
  MAPS   NOTIFICATIONS  STORAGE
    |         |          |
  OSM       FCM       Supabase
  OSRM
```

## 🛠️ Technology Stack

The proposed technology stack includes:

### Frontend
- React.js
- TypeScript
- Tailwind CSS
- Framer Motion
- Lucide Icons

### Backend
- Node.js
- Express.js
- TypeScript
- REST APIs

### Database & Authentication
- Supabase
- PostgreSQL
- Supabase Authentication
- Row Level Security
- Supabase Storage
- Supabase Realtime

### Maps & Geospatial Technology
- Leaflet
- OpenStreetMap
- OSRM
- openrouteservice

### Artificial Intelligence
- Google Gemini API
- AI-powered report classification
- Natural language processing
- Explainable AI insights

### Notifications
- Supabase Realtime & In-App Alerts
- Browser Notifications
- Email/SMS integrations where configured

### Deployment
- Vercel
- Supabase
- Configurable backend hosting

---

## 📂 Project Modules

The application is organized into the following major modules:

```text
NightPulse/
│
├── frontend/
│   ├── landing/
│   ├── authentication/
│   ├── dashboard/
│   ├── journey-planner/
│   ├── route-intelligence/
│   ├── vehicle-verification/
│   ├── journey-guardian/
│   ├── emergency-center/
│   ├── trusted-circle/
│   ├── community-reports/
│   ├── civic-dashboard/
│   ├── ai-assistant/
│   └── analytics/
│
├── backend/
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   ├── middleware/
│   ├── validators/
│   └── integrations/
│
├── database/
│   ├── migrations/
│   ├── schemas/
│   └── policies/
│
├── shared/
│   └── types/
│
├── tests/
│
├── docs/
│
├── .env.example
├── .gitignore
└── README.md
```

*This represents the intended modular organization; adapt it to the actual repository structure.*

## 🔐 Security & Privacy

Privacy and security are fundamental to NightPulse.

Security considerations include:

- Secure authentication.
- HTTPS communication.
- Role-based access control.
- Supabase Row Level Security.
- Input validation.
- API rate limiting.
- Secure environment variables.
- Restricted location sharing.
- User-controlled permissions.
- Data retention policies.
- Audit logging.
- Secure file uploads.
- Account and data deletion controls.

NightPulse follows a privacy-first design philosophy.

Users should remain in control of their personal information and location-sharing preferences.

## 📊 Expected Impact

NightPulse aims to contribute towards:

- More informed travel decisions.
- Greater visibility into route conditions.
- Improved journey communication.
- Better awareness of infrastructure problems.
- Stronger community participation.
- Improved infrastructure reporting.
- More transparent civic maintenance workflows.
- Privacy-conscious personal safety technology.

## 🚧 Current Development Status

NightPulse is an evolving project developed as an innovative solution for women's safety under the Open Challenge Solutions domain of International Hackathon 5.0.

The project vision includes a comprehensive web application covering route intelligence, vehicle verification, journey monitoring, emergency assistance, community reporting, AI-powered insights and infrastructure intelligence.

Actual implementation and integration status should be verified against the current repository.

Some advanced capabilities require external API credentials, authorized data providers, backend services, and deployment configuration.

## 🔮 Future Scope

Potential future developments include:

- Dedicated Android and iOS applications.
- Smartwatch integration.
- Advanced AI-based route intelligence.
- More comprehensive infrastructure datasets.
- Authorized vehicle information integrations.
- Municipal infrastructure partnerships.
- Campus security integrations.
- Improved offline capabilities.
- Multilingual voice assistant.
- Advanced geospatial analytics.
- Smart-city infrastructure integrations.

## 👥 Team — HEXACORE

**International Hackathon 5.0**

Domain: Open Challenge Solutions

Project: NightPulse

Team responsibilities:

- Prekshithaa — SPOC / Team Lead
- Leena — Research Analyst
- Suraj — Developer
- Himamshu — Tester
- Shailesh — Documentation Lead
- Keerthana M — Research Analyst

Institution: University of Visvesvaraya College of Engineering (UVCE).

## 🏆 Hackathon

Developed as a proposed solution for:

**International Hackathon 5.0 — Round 1**

Organized by:
- Kalaignar Karunanidhi Institute of Technology, Coimbatore.
- ECLearnix EdTech LLC, Wyoming, USA.

Domain: Domain 1 — Open Challenge Solutions.

## 🤝 Contributing

Contributions, suggestions, and ideas are welcome.

If you would like to contribute:

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Test your implementation.
5. Submit a pull request.

Please follow the project's coding standards and security practices.

## 📄 License

A license has not yet been specified.

Add an appropriate open-source license before accepting external contributions.

---

## 🌙 Our Vision

**NightPulse — Every Journey Deserves Better Intelligence.**

We believe personal safety should not depend on fragmented applications or incomplete information.

By combining AI, geospatial intelligence, community participation, privacy-first monitoring and infrastructure awareness, NightPulse aims to create a more informed and connected journey experience.

**Choose Your Route. Stay Connected. Get Home With a Plan.**
