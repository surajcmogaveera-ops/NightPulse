import type {
  AuditLogEntry,
  CommunityReport,
  EmergencyEvent,
  InfrastructureIssue,
  JourneySession,
  PublicFacilityPin,
  SavedPlace,
  StreetlightAsset,
  TrustedContact,
  VehicleVerificationRecord,
} from '../types/nightpulse';

// Clearly labeled Bengaluru demonstration dataset used ONLY in Demo Mode or when live Supabase PostgreSQL has no records yet.
export const DEMO_CENTER = { lat: 12.9716, lng: 77.5946 };

export const DEMO_STREETLIGHTS: StreetlightAsset[] = [
  { id: 'sl-1', poleCode: 'BLR-IND-104', lat: 12.9748, lng: 77.6042, corridor: 'MG Road Corridor', status: 'operational', lastVerifiedAt: '2026-11-26T21:15:00Z' },
  { id: 'sl-2', poleCode: 'BLR-IND-109', lat: 12.9761, lng: 77.6114, corridor: 'Trinity Circle', status: 'operational', lastVerifiedAt: '2026-11-26T21:20:00Z' },
  { id: 'sl-3', poleCode: 'BLR-IND-118', lat: 12.9784, lng: 77.6202, corridor: 'Indiranagar 100ft Rd', status: 'operational', lastVerifiedAt: '2026-11-26T22:00:00Z' },
  { id: 'sl-4', poleCode: 'BLR-UL-042', lat: 12.9721, lng: 77.6189, corridor: 'Ulsoor Lake Service Lane', status: 'reported_outage', lastVerifiedAt: '2026-11-27T19:30:00Z' },
  { id: 'sl-5', poleCode: 'BLR-UL-045', lat: 12.9702, lng: 77.6245, corridor: 'Domlur Flyover Underpass', status: 'reported_outage', lastVerifiedAt: '2026-11-27T20:05:00Z' },
  { id: 'sl-6', poleCode: 'BLR-CB-201', lat: 12.9682, lng: 77.5985, corridor: 'Richmond Road', status: 'operational', lastVerifiedAt: '2026-11-27T18:10:00Z' },
  { id: 'sl-7', poleCode: 'BLR-CB-214', lat: 12.9639, lng: 77.6031, corridor: 'Langford Gardens', status: 'maintenance_scheduled', lastVerifiedAt: '2026-11-25T16:40:00Z' },
  { id: 'sl-8', poleCode: 'BLR-IND-132', lat: 12.9795, lng: 77.6382, corridor: 'CMH Road Metro Approach', status: 'operational', lastVerifiedAt: '2026-11-27T20:15:00Z' },
];

export const DEMO_FACILITIES: PublicFacilityPin[] = [
  { id: 'fac-1', name: 'MG Road Metro Station', kind: 'transit', lat: 12.9756, lng: 77.6066, openStatus: 'Trains until 23:30 IST', source: 'Sample Civic Dataset', verifiedAt: '2026-11-27T19:00:00Z' },
  { id: 'fac-2', name: 'Trinity Metro Hub', kind: 'transit', lat: 12.9730, lng: 77.6170, openStatus: 'Trains until 23:30 IST', source: 'Sample Civic Dataset', verifiedAt: '2026-11-27T19:00:00Z' },
  { id: 'fac-3', name: 'Apollo 24x7 Pharmacy (Indiranagar)', kind: 'pharmacy', lat: 12.9781, lng: 77.6361, openStatus: 'Open 24 Hours (Sample)', source: 'Sample Civic Dataset', verifiedAt: '2026-11-27T18:30:00Z' },
  { id: 'fac-4', name: 'St. Martha / Central Emergency Wing', kind: 'hospital', lat: 12.9698, lng: 77.5920, openStatus: '24/7 Emergency Triage (Sample)', source: 'Sample Civic Dataset', verifiedAt: '2026-11-27T18:00:00Z' },
  { id: 'fac-5', name: 'Cubbon Park Civic Assistance Booth', kind: 'police_post', lat: 12.9765, lng: 77.5975, openStatus: 'Staffed Evening Shift (Sample)', source: 'Sample Civic Dataset', verifiedAt: '2026-11-27T17:45:00Z' },
];

export const DEMO_REPORTS: CommunityReport[] = [
  {
    id: 'rep-demo-1',
    authorId: 'demo-user',
    anonymous: true,
    category: 'broken_streetlight',
    title: 'Three sequential LED poles dark near Ulsoor service lane',
    description: 'Poles BLR-UL-042 through 044 are unlit after 18:30, leaving a 180m pedestrian stretch dark.',
    locationLabel: 'Ulsoor Lake Service Lane, Bengaluru',
    lat: 12.9721,
    lng: 77.6189,
    severity: 'high',
    status: 'community_corroborated',
    corroborationCount: 4,
    aiSummary: 'Classified: Broken Streetlight · High priority (4 corroborating reports within 350m).',
    createdAt: '2026-11-27T19:10:00Z',
    updatedAt: '2026-11-27T20:10:00Z',
  },
  {
    id: 'rep-demo-2',
    authorId: 'demo-user-2',
    anonymous: false,
    category: 'damaged_footpath',
    title: 'Uncovered utility trench obstructing pedestrian walkway',
    description: 'Sidewalk slabs removed near Domlur underpass; pedestrians forced onto active carriageway.',
    locationLabel: 'Domlur Flyover Underpass, Bengaluru',
    lat: 12.9702,
    lng: 77.6245,
    severity: 'critical',
    status: 'forwarded_to_authority',
    corroborationCount: 6,
    aiSummary: 'Classified: Damaged Footpath · Critical accessibility & pedestrian risk.',
    createdAt: '2026-11-26T17:40:00Z',
    updatedAt: '2026-11-27T14:20:00Z',
  },
  {
    id: 'rep-demo-3',
    authorId: 'demo-user-3',
    anonymous: true,
    category: 'poorly_lit_road',
    title: 'Tree canopy blocking streetlamp illumination on Langford cross',
    description: 'Foliage overhangs pole BLR-CB-214; pavement visibility drops significantly after dusk.',
    locationLabel: 'Langford Gardens Cross, Bengaluru',
    lat: 12.9639,
    lng: 77.6031,
    severity: 'medium',
    status: 'under_review',
    corroborationCount: 2,
    aiSummary: 'Classified: Poorly Lit Road · Pending 3rd corroboration or moderator review.',
    createdAt: '2026-11-27T18:15:00Z',
    updatedAt: '2026-11-27T18:15:00Z',
  },
];

export const DEMO_ISSUES: InfrastructureIssue[] = [
  {
    id: 'iss-1',
    title: 'Ulsoor Service Lane Feeder Line Outage (3 Poles)',
    area: 'East Zone · Ward 89',
    category: 'Streetlight Infrastructure',
    severity: 'high',
    priorityScore: 89,
    status: 'assigned',
    department: 'BESCOM Streetlight Maintenance',
    reportCount: 4,
    resolutionNotes: 'Crew dispatched for relay box inspection.',
    createdBy: 'civic-mod-1',
    createdAt: '2026-11-27T20:15:00Z',
    updatedAt: '2026-11-27T20:30:00Z',
  },
  {
    id: 'iss-2',
    title: 'Domlur Underpass Footpath Trench Barricading',
    area: 'East Zone · Ward 112',
    category: 'Pedestrian Accessibility',
    severity: 'critical',
    priorityScore: 94,
    status: 'in_progress',
    department: 'BBMP Road Infrastructure',
    reportCount: 6,
    resolutionNotes: 'Temporary reflective barricades requested; concrete slab replacement scheduled.',
    createdBy: 'civic-mod-1',
    createdAt: '2026-11-26T19:00:00Z',
    updatedAt: '2026-11-27T16:00:00Z',
  },
  {
    id: 'iss-3',
    title: 'CMH Road Metro Exit Lighting Upgrade',
    area: 'Indiranagar · Ward 80',
    category: 'Streetlight Infrastructure',
    severity: 'low',
    priorityScore: 42,
    status: 'resolved',
    department: 'BESCOM Streetlight Maintenance',
    reportCount: 3,
    resolutionNotes: '40W LED luminaires replaced and verified operational.',
    createdBy: 'civic-mod-1',
    createdAt: '2026-11-20T12:00:00Z',
    updatedAt: '2026-11-24T10:30:00Z',
  },
];

export const DEMO_CONTACTS: TrustedContact[] = [
  {
    id: 'tc-1',
    ownerId: 'demo-user',
    name: 'Ananya Rao (Sample)',
    email: 'ananya.sample@example.org',
    phone: '+91 98450 00112',
    relationship: 'Sister',
    priority: 'primary',
    shareJourney: true,
    emergencyAlert: true,
    status: 'active',
    availabilityNote: 'Available evenings (voluntarily shared)',
    createdAt: '2026-11-10T10:00:00Z',
    updatedAt: '2026-11-27T18:00:00Z',
  },
  {
    id: 'tc-2',
    ownerId: 'demo-user',
    name: 'Meera Nair (Sample)',
    email: 'meera.sample@example.org',
    phone: '+91 98801 00452',
    relationship: 'Flatmate',
    priority: 'secondary',
    shareJourney: true,
    emergencyAlert: true,
    status: 'active',
    availabilityNote: 'At home in Indiranagar',
    createdAt: '2026-11-12T14:00:00Z',
    updatedAt: '2026-11-27T19:00:00Z',
  },
  {
    id: 'tc-3',
    ownerId: 'demo-user',
    name: 'Campus Transit Desk (Sample)',
    email: 'campus.desk@example.edu',
    phone: '080-2293-0000',
    relationship: 'Campus Security',
    priority: 'campus',
    shareJourney: false,
    emergencyAlert: true,
    status: 'active',
    createdAt: '2026-11-15T09:00:00Z',
    updatedAt: '2026-11-15T09:00:00Z',
  },
];

export const DEMO_JOURNEYS: JourneySession[] = [
  {
    id: 'jr-demo-1',
    ownerId: 'demo-user',
    originLabel: 'MG Road Metro Station, Bengaluru',
    destinationLabel: 'Indiranagar 100ft Road, Bengaluru',
    travelMode: 'TRANSIT',
    selectedRouteLabel: 'Route A · MG Rd & CMH Illuminated Arterial',
    intelligenceScore: 81,
    confidenceLevel: 'High',
    status: 'completed',
    expectedArrival: '21:15 IST',
    milestones: [
      { id: 'm1', label: 'Journey started', reached: true, checkedInAt: '20:42 IST' },
      { id: 'm2', label: 'Boarded Metro at MG Road', reached: true, checkedInAt: '20:48 IST' },
      { id: 'm3', label: 'Arrived Indiranagar Station', reached: true, checkedInAt: '21:04 IST' },
      { id: 'm4', label: 'Confirmed arrival at destination', reached: true, checkedInAt: '21:12 IST' },
    ],
    notes: 'Well-lit station concourse; auto stand outside exit B.',
    createdAt: '2026-11-26T20:40:00Z',
    updatedAt: '2026-11-26T21:12:00Z',
  },
];

export const DEMO_VEHICLES: VehicleVerificationRecord[] = [
  {
    id: 'veh-demo-1',
    ownerId: 'demo-user',
    registrationNumber: 'KA-03-MN-4821',
    category: 'cab',
    provider: 'Sample Ride Aggregator',
    driverName: 'Ramesh K. (Sample)',
    pickupLocation: 'MG Road Metro Exit B',
    expectedDestination: 'Indiranagar 12th Main',
    ocrExtractedText: 'KA 03 MN 4821',
    comparisonStatus: 'details_compared',
    mismatchNotes: 'User confirmed extracted plate matches booking screen. Official Vahan registry check unavailable in Demo Mode.',
    createdAt: '2026-11-26T21:05:00Z',
  },
];

export const DEMO_PLACES: SavedPlace[] = [
  { id: 'sp-1', ownerId: 'demo-user', label: 'Campus Main Gate', address: 'St. Joseph / MG Road Corridor, Bengaluru', lat: 12.9718, lng: 77.5964, category: 'campus', createdAt: '2026-11-01T10:00:00Z' },
  { id: 'sp-2', ownerId: 'demo-user', label: 'Indiranagar Residence', address: '12th Main, Indiranagar, Bengaluru', lat: 12.9784, lng: 77.6408, category: 'home', createdAt: '2026-11-01T10:00:00Z' },
  { id: 'sp-3', ownerId: 'demo-user', label: 'MG Road Metro Hub', address: 'MG Road, Bengaluru', lat: 12.9756, lng: 77.6066, category: 'transit', createdAt: '2026-11-01T10:00:00Z' },
];

export const DEMO_EMERGENCY_EVENTS: EmergencyEvent[] = [];

export const DEMO_AUDIT_LOGS: AuditLogEntry[] = [
  { id: 'aud-1', actorRole: 'civic_authority', action: 'ASSIGN_DEPARTMENT', target: 'iss-1 (BESCOM)', timestamp: '2026-11-27T20:30:00Z', outcome: 'allowed' },
  { id: 'aud-2', actorRole: 'moderator', action: 'CORROBORATE_REPORT', target: 'rep-demo-1', timestamp: '2026-11-27T20:10:00Z', outcome: 'allowed' },
  { id: 'aud-3', actorRole: 'traveller', action: 'READ_PRIVATE_SETTINGS', target: 'other-user-id', timestamp: '2026-11-27T19:42:00Z', outcome: 'blocked' },
];

export const DEMO_PATHS = {
  routeA: [
    { lat: 12.9718, lng: 77.5964 },
    { lat: 12.9748, lng: 77.6042 },
    { lat: 12.9761, lng: 77.6114 },
    { lat: 12.9784, lng: 77.6202 },
    { lat: 12.9788, lng: 77.6310 },
    { lat: 12.9784, lng: 77.6408 },
  ],
  routeB: [
    { lat: 12.9718, lng: 77.5964 },
    { lat: 12.9710, lng: 77.6075 },
    { lat: 12.9721, lng: 77.6189 },
    { lat: 12.9702, lng: 77.6245 },
    { lat: 12.9745, lng: 77.6345 },
    { lat: 12.9784, lng: 77.6408 },
  ],
  routeC: [
    { lat: 12.9718, lng: 77.5964 },
    { lat: 12.9682, lng: 77.5985 },
    { lat: 12.9639, lng: 77.6031 },
    { lat: 12.9655, lng: 77.6190 },
    { lat: 12.9715, lng: 77.6330 },
    { lat: 12.9784, lng: 77.6408 },
  ],
};

export const INDIA_EMERGENCY_DIRECTORY = [
  { service: 'National Emergency Helpline (ERSS)', number: '112', coverage: 'Pan-India Police / Fire / Medical Dispatch', note: 'Verify local tower & network availability.' },
  { service: 'Women Helpline', number: '1091', coverage: '24x7 Police Women Assistance Desk', note: 'Regional state helpline routing.' },
  { service: 'Police Control Room', number: '100', coverage: 'Direct Municipal Police Dispatch', note: 'Integrated with 112 in most states.' },
  { service: 'Emergency Ambulance', number: '108', coverage: 'State Emergency Medical Services', note: 'Availability varies by district.' },
  { service: 'Cyber & Digital Stalking Helpline', number: '1930', coverage: 'National Cybercrime Reporting', note: 'For digital harassment or impersonation.' },
];
