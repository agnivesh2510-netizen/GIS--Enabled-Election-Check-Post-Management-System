import { NavRoute, RoleCode } from '../types/schema';

export type Language = 'en' | 'kn';

export interface Translations {
  brand: {
    appName: string;
    deptShort: string;
    govtKarnataka: string;
    ksp: string;
    districtHeader: string;
    districtLocation: string;
    internalOps: string;
    authorizedOnly: string;
    demoDataset: string;
    demoDataBadge: string;
  };
  auth: {
    heroTitle: string;
    heroSubtitle: string;
    statCheckPosts: string;
    statSchema: string;
    statRoles: string;
    signInTitle: string;
    signInSubtitle: string;
    emailLabel: string;
    passwordLabel: string;
    forgotPassword: string;
    signInButton: string;
    backToSignIn: string;
    resetTitle: string;
    resetSubtitle: string;
    resetEmailLabel: string;
    resetButton: string;
    demoRolesTitle: string;
    oneClickEval: string;
    errorEmptyEmail: string;
    errorEmptyPass: string;
    errorNotFound: string;
    errorInvalidEmail: string;
  };
  navGroups: {
    overview: string;
    operations: string;
    records: string;
    monitoring: string;
    administration: string;
    account: string;
  };
  routes: Record<NavRoute, string>;
  roles: Record<RoleCode, string>;
  common: {
    newInspection: string;
    logShort: string;
    signOut: string;
    openGisMap: string;
    viewOnMap: string;
    registerInspection: string;
    viewAll: string;
    viewMap: string;
    allInspections: string;
    addCheckPost: string;
    addVehicle: string;
    linkPassenger: string;
    uploadDocument: string;
    recordCash: string;
    recordGoods: string;
    registerViolation: string;
    reportIncident: string;
    exportCsv: string;
    markAllRead: string;
    pauseStream: string;
    resumeStream: string;
    addUser: string;
    saveChanges: string;
    cancel: string;
    resetData: string;
    allStatus: string;
    allStatuses: string;
    allTaluks: string;
    allCategories: string;
    allCheckPosts: string;
    allReviewStates: string;
    fitDistrict: string;
    details: string;
    logInspection: string;
    accessRestricted: string;
    returnToDashboard: string;
    language: string;
    theme: string;
    darkMode: string;
    lightMode: string;
  };
  statuses: Record<string, string>;
  pages: {
    dashboardTitle: string;
    dashboardSubtitle: string;
    kpiCheckPosts: string;
    kpiVehiclesInspected: string;
    kpiViolations: string;
    kpiIncidents: string;
    kpiCashGoods: string;
    chartInspectionTrend: string;
    chartInspectionTrendSub: string;
    checkPostOverview: string;
    recentInspections: string;
    alertsNotices: string;
    gisTitle: string;
    gisNotice: string;
    gisSearchPlaceholder: string;
    checkPostsTitle: string;
    checkPostsSubtitle: string;
    inspectionsTitle: string;
    inspectionsSubtitle: string;
    vehiclesTitle: string;
    vehiclesSubtitle: string;
    driversTitle: string;
    driversSubtitle: string;
    passengersTitle: string;
    passengersSubtitle: string;
    documentsTitle: string;
    documentsSubtitle: string;
    cashTitle: string;
    cashSubtitle: string;
    goodsTitle: string;
    goodsSubtitle: string;
    violationsTitle: string;
    violationsSubtitle: string;
    incidentsTitle: string;
    incidentsSubtitle: string;
    monitoringTitle: string;
    monitoringSubtitle: string;
    analyticsTitle: string;
    analyticsSubtitle: string;
    notificationsTitle: string;
    notificationsSubtitle: string;
    usersTitle: string;
    usersSubtitle: string;
    rolesTitle: string;
    rolesSubtitle: string;
    auditTitle: string;
    auditSubtitle: string;
    settingsTitle: string;
    settingsSubtitle: string;
    profileTitle: string;
    profileSubtitle: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brand: {
      appName: 'Shivamogga ECPMS',
      deptShort: 'District Police · Karnataka',
      govtKarnataka: 'Government of Karnataka',
      ksp: 'Karnataka State Police',
      districtHeader: 'Government of Karnataka · Shivamogga District Police',
      districtLocation: 'Shivamogga District, Karnataka',
      internalOps: 'Shivamogga District · Internal Operational System',
      authorizedOnly: 'Authorized personnel only',
      demoDataset: 'Demonstration dataset',
      demoDataBadge: 'Demonstration data',
    },
    auth: {
      heroTitle: 'GIS-Enabled Election Check Post Management',
      heroSubtitle:
        'Centralized platform for registered check posts, vehicle inspections, linked driver and passenger records, cash and goods documentation, violations, incidents, and role-audited oversight.',
      statCheckPosts: 'Demo check posts',
      statSchema: 'PostGIS schema',
      statRoles: 'RBAC enforced',
      signInTitle: 'Sign in to workspace',
      signInSubtitle: 'Prepared for JWT-backed session authentication and role-based access.',
      emailLabel: 'Username or official email',
      passwordLabel: 'Password',
      forgotPassword: 'Forgot password?',
      signInButton: 'Sign In',
      backToSignIn: 'Back to sign in',
      resetTitle: 'Reset password',
      resetSubtitle:
        'Enter your registered department email. In production, password resets are verified by the District Administrator.',
      resetEmailLabel: 'Official email',
      resetButton: 'Request Reset Link',
      demoRolesTitle: 'Demonstration role access',
      oneClickEval: 'One-click evaluation',
      errorEmptyEmail: 'Enter an authorized username, employee code, or email address.',
      errorEmptyPass: 'Enter your account password.',
      errorNotFound:
        'Account not found in the demonstration directory. Select a role below or check the email.',
      errorInvalidEmail: 'Enter a valid official email address.',
    },
    navGroups: {
      overview: 'Overview',
      operations: 'Operations',
      records: 'Record Management',
      monitoring: 'Monitoring',
      administration: 'Administration',
      account: 'Account',
    },
    routes: {
      dashboard: 'Dashboard',
      'gis-map': 'GIS Map',
      'check-posts': 'Check Posts',
      inspections: 'Vehicle Inspections',
      vehicles: 'Vehicles',
      drivers: 'Drivers',
      passengers: 'Passengers',
      documents: 'Documents',
      'cash-records': 'Cash Records',
      'goods-records': 'Goods Records',
      violations: 'Violations',
      incidents: 'Incidents',
      'live-monitoring': 'Live Monitoring',
      analytics: 'Analytics & Reports',
      notifications: 'Notifications',
      users: 'User Management',
      roles: 'Role & Permissions',
      'audit-logs': 'Audit Logs',
      settings: 'Settings',
      profile: 'Profile & Session',
    },
    roles: {
      DISTRICT_ADMIN: 'District Administrator',
      CHECKPOST_OFFICER: 'Check-Post Officer',
      SUPERVISORY_OFFICER: 'Supervisory Officer',
      READ_ONLY_VIEWER: 'Read-Only Viewer',
    },
    common: {
      newInspection: 'New Inspection',
      logShort: 'Log',
      signOut: 'Sign out',
      openGisMap: 'Open GIS Map',
      viewOnMap: 'View on Map',
      registerInspection: 'Register Inspection',
      viewAll: 'View all',
      viewMap: 'View map',
      allInspections: 'All inspections',
      addCheckPost: 'Add Check Post',
      addVehicle: 'Add Vehicle',
      linkPassenger: 'Link Passenger',
      uploadDocument: 'Upload Document',
      recordCash: 'Record Cash Finding',
      recordGoods: 'Record Goods Finding',
      registerViolation: 'Register Violation',
      reportIncident: 'Report Incident',
      exportCsv: 'Export CSV',
      markAllRead: 'Mark All Read',
      pauseStream: 'Pause Stream',
      resumeStream: 'Resume Stream',
      addUser: 'Add User',
      saveChanges: 'Save Changes',
      cancel: 'Cancel',
      resetData: 'Reset Data',
      allStatus: 'All Status',
      allStatuses: 'All Statuses',
      allTaluks: 'All Taluks',
      allCategories: 'All Categories',
      allCheckPosts: 'All Check Posts',
      allReviewStates: 'All Review States',
      fitDistrict: 'Fit District',
      details: 'Details',
      logInspection: 'Log Inspection',
      accessRestricted: 'Access restricted',
      returnToDashboard: 'Return to Dashboard',
      language: 'Language',
      theme: 'Appearance',
      darkMode: 'Dark',
      lightMode: 'Light',
    },
    statuses: {
      Active: 'Active',
      Inactive: 'Inactive',
      Pending: 'Pending',
      'In Progress': 'In Progress',
      Completed: 'Completed',
      Open: 'Open',
      'Under Review': 'Under Review',
      Resolved: 'Resolved',
      Referred: 'Referred',
      Reported: 'Reported',
      Acknowledged: 'Acknowledged',
      'In Review': 'In Review',
      Closed: 'Closed',
      Verified: 'Verified',
      'Pending Review': 'Pending Review',
      'Needs Clarification': 'Needs Clarification',
      Recorded: 'Recorded',
      Cleared: 'Cleared',
      Escalated: 'Escalated',
    },
    pages: {
      dashboardTitle: 'Operational Dashboard',
      dashboardSubtitle:
        'Shivamogga District election check-post overview. All figures reflect the current demonstration dataset and update immediately as records change.',
      kpiCheckPosts: 'Registered Check Posts',
      kpiVehiclesInspected: 'Vehicles Inspected',
      kpiViolations: 'Violations Recorded',
      kpiIncidents: 'Reported Incidents',
      kpiCashGoods: 'Cash & Goods Records',
      chartInspectionTrend: 'Inspection Activity Trend',
      chartInspectionTrendSub: 'Daily inspection volume, completions, and records with logged findings',
      checkPostOverview: 'Check-Post Overview',
      recentInspections: 'Recent Vehicle Inspections',
      alertsNotices: 'Alerts & Notices',
      gisTitle: 'GIS Check Posts',
      gisNotice:
        'Demonstration coordinates · Approximate Shivamogga taluk corridors (not verified police sites)',
      gisSearchPlaceholder: 'Search name, ID or taluk',
      checkPostsTitle: 'Check Posts',
      checkPostsSubtitle:
        'Manage registered district check posts, operational status, demonstration GIS coordinates, and assigned personnel.',
      inspectionsTitle: 'Vehicle Inspections',
      inspectionsSubtitle:
        'Centralized vehicle inspection register linking check posts, vehicles, drivers, passengers, supporting documents, and recorded findings.',
      vehiclesTitle: 'Vehicles',
      vehiclesSubtitle:
        'Interconnected vehicle records showing linked drivers, passengers, and inspection histories.',
      driversTitle: 'Drivers',
      driversSubtitle:
        'Driving licence and contact fields are masked by default. Authorized roles may reveal individual records with audit logging.',
      passengersTitle: 'Passengers',
      passengersSubtitle:
        'Passenger records linked to vehicles and inspections using masked identification references.',
      documentsTitle: 'Documents',
      documentsSubtitle:
        'Supporting inspection forms, declarations, manifests, and attachments prepared for backend object storage.',
      cashTitle: 'Cash Records',
      cashSubtitle:
        'Neutral documentation of cash-related inspection findings. Recorded entries do not automatically imply an offence or seizure.',
      goodsTitle: 'Goods Records',
      goodsSubtitle:
        'Factual log of goods-related findings noted during vehicle inspections. Entries remain neutral until reviewed by authorized personnel.',
      violationsTitle: 'Violations',
      violationsSubtitle:
        'Track recorded violation references, linked check posts and inspections, supporting documents, and review statuses.',
      incidentsTitle: 'Incidents',
      incidentsSubtitle:
        'Operational incident register covering field notices, traffic congestion, equipment issues, and documented disputes.',
      monitoringTitle: 'Live Monitoring',
      monitoringSubtitle:
        'Operational activity stream prepared for WebSocket updates from FastAPI backend services.',
      analyticsTitle: 'Analytics & Reports',
      analyticsSubtitle:
        'Demonstration operational comparisons across check posts, vehicle categories, inspection statuses, and logged findings.',
      notificationsTitle: 'Notifications',
      notificationsSubtitle:
        'Operational alerts for newly logged inspections, violations, incidents, and document review queues.',
      usersTitle: 'User Management',
      usersSubtitle:
        'Manage department accounts, operational ranks, assigned roles, and account activation states.',
      rolesTitle: 'Role & Permissions',
      rolesSubtitle:
        'Configure the frontend RBAC permission matrix aligned with backend authorization policies.',
      auditTitle: 'Audit Logs',
      auditSubtitle:
        'Chronological accountability trail capturing authentication events, record updates, status changes, and sensitive field reveals.',
      settingsTitle: 'System Settings',
      settingsSubtitle:
        'Workspace preferences, language selection, privacy defaults, GIS map defaults, and demonstration dataset controls.',
      profileTitle: 'Profile & Session',
      profileSubtitle:
        'Active account metadata, assigned check posts, and demonstration role switcher.',
    },
  },
  kn: {
    brand: {
      appName: 'ಶಿವಮೊಗ್ಗ ಇಸಿಪಿಎಂಎಸ್',
      deptShort: 'ಜಿಲ್ಲಾ ಪೊಲೀಸ್ · ಕರ್ನಾಟಕ',
      govtKarnataka: 'ಕರ್ನಾಟಕ ಸರ್ಕಾರ',
      ksp: 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ಪೊಲೀಸ್',
      districtHeader: 'ಕರ್ನಾಟಕ ಸರ್ಕಾರ · ಶಿವಮೊಗ್ಗ ಜಿಲ್ಲಾ ಪೊಲೀಸ್',
      districtLocation: 'ಶಿವಮೊಗ್ಗ ಜಿಲ್ಲೆ, ಕರ್ನಾಟಕ',
      internalOps: 'ಶಿವಮೊಗ್ಗ ಜಿಲ್ಲೆ · ಆಂತರಿಕ ಕಾರ್ಯಾಚರಣೆ ವ್ಯವಸ್ಥೆ',
      authorizedOnly: 'ಅಧಿಕೃತ ಸಿಬ್ಬಂದಿಗೆ ಮಾತ್ರ',
      demoDataset: 'ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ದತ್ತಾಂಶ',
      demoDataBadge: 'ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ದತ್ತಾಂಶ',
    },
    auth: {
      heroTitle: 'ಜಿಐಎಸ್-ಆಧಾರಿತ ಚುನಾವಣಾ ಚೆಕ್ ಪೋಸ್ಟ್ ನಿರ್ವಹಣೆ',
      heroSubtitle:
        'ನೋಂದಾಯಿತ ಚೆಕ್ ಪೋಸ್ಟ್‌ಗಳು, ವಾಹನ ತಪಾಸಣೆಗಳು, ಚಾಲಕ ಮತ್ತು ಪ್ರಯಾಣಿಕರ ದಾಖಲೆಗಳು, ನಗದು ಹಾಗೂ ಸರಕು ದಾಖಲಾತಿ, ಉಲ್ಲಂಘನೆಗಳು, ಘಟನೆಗಳು ಮತ್ತು ಲೆಕ್ಕಪರಿಶೋಧಿತ ಮೇಲ್ವಿಚಾರಣೆಗಾಗಿ ಕೇಂದ್ರೀಕೃತ ವೇದಿಕೆ.',
      statCheckPosts: 'ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ಚೆಕ್ ಪೋಸ್ಟ್‌ಗಳು',
      statSchema: 'PostGIS ರಚನೆ',
      statRoles: 'RBAC ನಿಯಂತ್ರಣ',
      signInTitle: 'ಕಾರ್ಯಕ್ಷೇತ್ರಕ್ಕೆ ಲಾಗಿನ್ ಆಗಿ',
      signInSubtitle: 'JWT ಆಧಾರಿತ ಸೆಷನ್ ದೃಢೀಕರಣ ಮತ್ತು ಪಾತ್ರ-ಆಧಾರಿತ ಪ್ರವೇಶಕ್ಕೆ ಸಿದ್ಧವಾಗಿದೆ.',
      emailLabel: 'ಬಳಕೆದಾರ ಹೆಸರು ಅಥವಾ ಅಧಿಕೃತ ಇಮೇಲ್',
      passwordLabel: 'ಪಾಸ್‌ವರ್ಡ್',
      forgotPassword: 'ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರಾ?',
      signInButton: 'ಲಾಗಿನ್ ಆಗಿ',
      backToSignIn: 'ಲಾಗಿನ್ ಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
      resetTitle: 'ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸಿ',
      resetSubtitle:
        'ನಿಮ್ಮ ನೋಂದಾಯಿತ ಇಲಾಖಾ ಇಮೇಲ್ ನಮೂದಿಸಿ. ನೈಜ ಬಳಕೆಯಲ್ಲಿ ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವಿಕೆಯನ್ನು ಜಿಲ್ಲಾ ಆಡಳಿತಾಧಿಕಾರಿ ದೃಢೀಕರಿಸುತ್ತಾರೆ.',
      resetEmailLabel: 'ಅಧಿಕೃತ ಇಮೇಲ್',
      resetButton: 'ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಕೋರಿ',
      demoRolesTitle: 'ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ಪಾತ್ರ ಪ್ರವೇಶ',
      oneClickEval: 'ಒಂದು-ಕ್ಲಿಕ್ ಪರಿಶೀಲನೆ',
      errorEmptyEmail: 'ಅಧಿಕೃತ ಬಳಕೆದಾರ ಹೆಸರು, ಸಿಬ್ಬಂದಿ ಸಂಕೇತ ಅಥವಾ ಇಮೇಲ್ ನಮೂದಿಸಿ.',
      errorEmptyPass: 'ನಿಮ್ಮ ಖಾತೆಯ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ.',
      errorNotFound:
        'ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ಪಟ್ಟಿಯಲ್ಲಿ ಖಾತೆ ಕಂಡುಬಂದಿಲ್ಲ. ಕೆಳಗಿನ ಪಾತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಇಮೇಲ್ ಪರಿಶೀಲಿಸಿ.',
      errorInvalidEmail: 'ಮಾನ್ಯವಾದ ಅಧಿಕೃತ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ.',
    },
    navGroups: {
      overview: 'ಅವಲೋಕನ',
      operations: 'ಕಾರ್ಯಾಚರಣೆಗಳು',
      records: 'ದಾಖಲೆ ನಿರ್ವಹಣೆ',
      monitoring: 'ಮೇಲ್ವಿಚಾರಣೆ',
      administration: 'ಆಡಳಿತ',
      account: 'ಖಾತೆ',
    },
    routes: {
      dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      'gis-map': 'ಜಿಐಎಸ್ ನಕ್ಷೆ',
      'check-posts': 'ಚೆಕ್ ಪೋಸ್ಟ್‌ಗಳು',
      inspections: 'ವಾಹನ ತಪಾಸಣೆಗಳು',
      vehicles: 'ವಾಹನಗಳು',
      drivers: 'ಚಾಲಕರು',
      passengers: 'ಪ್ರಯಾಣಿಕರು',
      documents: 'ದಾಖಲೆಗಳು',
      'cash-records': 'ನಗದು ದಾಖಲೆಗಳು',
      'goods-records': 'ಸರಕು ದಾಖಲೆಗಳು',
      violations: 'ಉಲ್ಲಂಘನೆಗಳು',
      incidents: 'ಘಟನೆಗಳು',
      'live-monitoring': 'ನೇರ ಮೇಲ್ವಿಚಾರಣೆ',
      analytics: 'ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ವರದಿಗಳು',
      notifications: 'ಅಧಿಸೂಚನೆಗಳು',
      users: 'ಬಳಕೆದಾರ ನಿರ್ವಹಣೆ',
      roles: 'ಪಾತ್ರ ಮತ್ತು ಅನುಮತಿಗಳು',
      'audit-logs': 'ಆಡಿಟ್ ಲಾಗ್‌ಗಳು',
      settings: 'ಸಂಯೋಜನೆಗಳು',
      profile: 'ಪ್ರೊಫೈಲ್ ಮತ್ತು ಸೆಷನ್',
    },
    roles: {
      DISTRICT_ADMIN: 'ಜಿಲ್ಲಾ ಆಡಳಿತಾಧಿಕಾರಿ',
      CHECKPOST_OFFICER: 'ಚೆಕ್ ಪೋಸ್ಟ್ ಅಧಿಕಾರಿ',
      SUPERVISORY_OFFICER: 'ಮೇಲ್ವಿಚಾರಣಾ ಅಧಿಕಾರಿ',
      READ_ONLY_VIEWER: 'ಓದು-ಮಾತ್ರ ವೀಕ್ಷಕರು',
    },
    common: {
      newInspection: 'ಹೊಸ ತಪಾಸಣೆ',
      logShort: 'ದಾಖಲಿಸಿ',
      signOut: 'ಲಾಗ್ ಔಟ್',
      openGisMap: 'ಜಿಐಎಸ್ ನಕ್ಷೆ ತೆರೆಯಿರಿ',
      viewOnMap: 'ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಿ',
      registerInspection: 'ತಪಾಸಣೆ ನೋಂದಾಯಿಸಿ',
      viewAll: 'ಎಲ್ಲಾ ನೋಡಿ',
      viewMap: 'ನಕ್ಷೆ ನೋಡಿ',
      allInspections: 'ಎಲ್ಲಾ ತಪಾಸಣೆಗಳು',
      addCheckPost: 'ಚೆಕ್ ಪೋಸ್ಟ್ ಸೇರಿಸಿ',
      addVehicle: 'ವಾಹನ ಸೇರಿಸಿ',
      linkPassenger: 'ಪ್ರಯಾಣಿಕರನ್ನು ಜೋಡಿಸಿ',
      uploadDocument: 'ದಾಖಲೆ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
      recordCash: 'ನಗದು ವಿವರ ದಾಖಲಿಸಿ',
      recordGoods: 'ಸರಕು ವಿವರ ದಾಖಲಿಸಿ',
      registerViolation: 'ಉಲ್ಲಂಘನೆ ನೋಂದಾಯಿಸಿ',
      reportIncident: 'ಘಟನೆ ವರದಿ ಮಾಡಿ',
      exportCsv: 'CSV ರಫ್ತು ಮಾಡಿ',
      markAllRead: 'ಎಲ್ಲವನ್ನೂ ಓದಿದೆ ಎಂದು ಗುರುತಿಸಿ',
      pauseStream: 'ವಿರಾಮಗೊಳಿಸಿ',
      resumeStream: 'ಮುಂದುವರಿಸಿ',
      addUser: 'ಬಳಕೆದಾರರನ್ನು ಸೇರಿಸಿ',
      saveChanges: 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ',
      cancel: 'ರದ್ದುಮಾಡಿ',
      resetData: 'ದತ್ತಾಂಶ ಮರುಹೊಂದಿಸಿ',
      allStatus: 'ಎಲ್ಲಾ ಸ್ಥಿತಿ',
      allStatuses: 'ಎಲ್ಲಾ ಸ್ಥಿತಿಗಳು',
      allTaluks: 'ಎಲ್ಲಾ ತಾಲ್ಲೂಕುಗಳು',
      allCategories: 'ಎಲ್ಲಾ ವರ್ಗಗಳು',
      allCheckPosts: 'ಎಲ್ಲಾ ಚೆಕ್ ಪೋಸ್ಟ್‌ಗಳು',
      allReviewStates: 'ಎಲ್ಲಾ ಪರಿಶೀಲನಾ ಸ್ಥಿತಿ',
      fitDistrict: 'ಜಿಲ್ಲೆಗೆ ಹೊಂದಿಸಿ',
      details: 'ವಿವರಗಳು',
      logInspection: 'ತಪಾಸಣೆ ದಾಖಲಿಸಿ',
      accessRestricted: 'ಪ್ರವೇಶ ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ',
      returnToDashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಹಿಂತಿರುಗಿ',
      language: 'ಭಾಷೆ',
      theme: 'ಗೋಚರತೆ',
      darkMode: 'ಡಾರ್ಕ್',
      lightMode: 'ಲೈಟ್',
    },
    statuses: {
      Active: 'ಸಕ್ರಿಯ',
      Inactive: 'ನಿಷ್ಕ್ರಿಯ',
      Pending: 'ಬಾಕಿ ಇದೆ',
      'In Progress': 'ಪ್ರಗತಿಯಲ್ಲಿದೆ',
      Completed: 'ಪೂರ್ಣಗೊಂಡಿದೆ',
      Open: 'ತೆರೆದಿದೆ',
      'Under Review': 'ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ',
      Resolved: 'ಪರಿಹರಿಸಲಾಗಿದೆ',
      Referred: 'ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ',
      Reported: 'ವರದಿಯಾಗಿದೆ',
      Acknowledged: 'ಸ್ವೀಕರಿಸಲಾಗಿದೆ',
      'In Review': 'ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ',
      Closed: 'ಮುಚ್ಚಲಾಗಿದೆ',
      Verified: 'ದೃಢೀಕರಿಸಲಾಗಿದೆ',
      'Pending Review': 'ಪರಿಶೀಲನೆಗೆ ಬಾಕಿ',
      'Needs Clarification': 'ಸ್ಪಷ್ಟನೆ ಅಗತ್ಯವಿದೆ',
      Recorded: 'ದಾಖಲಿಸಲಾಗಿದೆ',
      Cleared: 'ಪರಿಶೀಲಿಸಿ ಮುಕ್ತಾಯ',
      Escalated: 'ಮೇಲ್ದರ್ಜೆಗೆ ಸಲ್ಲಿಸಲಾಗಿದೆ',
    },
    pages: {
      dashboardTitle: 'ಕಾರ್ಯಾಚರಣೆ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      dashboardSubtitle:
        'ಶಿವಮೊಗ್ಗ ಜಿಲ್ಲೆಯ ಚುನಾವಣಾ ಚೆಕ್ ಪೋಸ್ಟ್ ಅವಲೋಕನ. ಎಲ್ಲಾ ಅಂಕಿ-ಅಂಶಗಳು ಪ್ರಸ್ತುತ ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ದತ್ತಾಂಶವನ್ನು ಪ್ರತಿಬಿಂಬಿಸುತ್ತವೆ.',
      kpiCheckPosts: 'ನೋಂದಾಯಿತ ಚೆಕ್ ಪೋಸ್ಟ್‌ಗಳು',
      kpiVehiclesInspected: 'ತಪಾಸಣೆಗೊಂಡ ವಾಹನಗಳು',
      kpiViolations: 'ದಾಖಲಾದ ಉಲ್ಲಂಘನೆಗಳು',
      kpiIncidents: 'ವರದಿಯಾದ ಘಟನೆಗಳು',
      kpiCashGoods: 'ನಗದು ಮತ್ತು ಸರಕು ದಾಖಲೆಗಳು',
      chartInspectionTrend: 'ತಪಾಸಣೆ ಚಟುವಟಿಕೆಯ ಪ್ರವೃತ್ತಿ',
      chartInspectionTrendSub: 'ದೈನಂದಿನ ತಪಾಸಣೆ ಪ್ರಮಾಣ, ಪೂರ್ಣಗೊಂಡವು ಮತ್ತು ಕಂಡುಬಂದ ಅಂಶಗಳು',
      checkPostOverview: 'ಚೆಕ್ ಪೋಸ್ಟ್ ಅವಲೋಕನ',
      recentInspections: 'ಇತ್ತೀಚಿನ ವಾಹನ ತಪಾಸಣೆಗಳು',
      alertsNotices: 'ಎಚ್ಚರಿಕೆಗಳು ಮತ್ತು ಸೂಚನೆಗಳು',
      gisTitle: 'ಜಿಐಎಸ್ ಚೆಕ್ ಪೋಸ್ಟ್‌ಗಳು',
      gisNotice:
        'ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ನಿರ್ದೇಶಾಂಕಗಳು · ಅಂದಾಜು ಶಿವಮೊಗ್ಗ ತಾಲ್ಲೂಕು ಮಾರ್ಗಗಳು (ದೃಢೀಕೃತ ಪೊಲೀಸ್ ಸ್ಥಳಗಳಲ್ಲ)',
      gisSearchPlaceholder: 'ಹೆಸರು, ID ಅಥವಾ ತಾಲ್ಲೂಕು ಹುಡುಕಿ',
      checkPostsTitle: 'ಚೆಕ್ ಪೋಸ್ಟ್‌ಗಳು',
      checkPostsSubtitle:
        'ನೋಂದಾಯಿತ ಜಿಲ್ಲಾ ಚೆಕ್ ಪೋಸ್ಟ್‌ಗಳು, ಕಾರ್ಯಾಚರಣೆ ಸ್ಥಿತಿ, ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ಜಿಐಎಸ್ ನಿರ್ದೇಶಾಂಕಗಳು ಮತ್ತು ನಿಯೋಜಿತ ಸಿಬ್ಬಂದಿಯನ್ನು ನಿರ್ವಹಿಸಿ.',
      inspectionsTitle: 'ವಾಹನ ತಪಾಸಣೆಗಳು',
      inspectionsSubtitle:
        'ಚೆಕ್ ಪೋಸ್ಟ್‌ಗಳು, ವಾಹನಗಳು, ಚಾಲಕರು, ಪ್ರಯಾಣಿಕರು, ದಾಖಲೆಗಳು ಮತ್ತು ಪತ್ತೆಯಾದ ವಿವರಗಳನ್ನು ಜೋಡಿಸುವ ಕೇಂದ್ರೀಕೃತ ವಾಹನ ತಪಾಸಣಾ ನೋಂದಣಿ.',
      vehiclesTitle: 'ವಾಹನಗಳು',
      vehiclesSubtitle: 'ಸಂಬಂಧಿತ ಚಾಲಕರು, ಪ್ರಯಾಣಿಕರು ಮತ್ತು ತಪಾಸಣಾ ಇತಿಹಾಸವನ್ನು ತೋರಿಸುವ ವಾಹನ ದಾಖಲೆಗಳು.',
      driversTitle: 'ಚಾಲಕರು',
      driversSubtitle:
        'ಚಾಲನಾ ಪರವಾನಗಿ ಮತ್ತು ಸಂಪರ್ಕ ವಿವರಗಳನ್ನು ಪೂರ್ವನಿಯೋಜಿತವಾಗಿ ಮರೆಮಾಚಲಾಗಿದೆ. ಅಧಿಕೃತ ಪಾತ್ರಗಳಿಗೆ ಆಡಿಟ್ ದಾಖಲೆಯೊಂದಿಗೆ ನೋಡಲು ಅವಕಾಶವಿದೆ.',
      passengersTitle: 'ಪ್ರಯಾಣಿಕರು',
      passengersSubtitle:
        'ಮರೆಮಾಚಿದ ಗುರುತಿನ ಸಂಕೇತಗಳೊಂದಿಗೆ ವಾಹನಗಳು ಮತ್ತು ತಪಾಸಣೆಗಳಿಗೆ ಜೋಡಿಸಲಾದ ಪ್ರಯಾಣಿಕರ ದಾಖಲೆಗಳು.',
      documentsTitle: 'ದಾಖಲೆಗಳು',
      documentsSubtitle:
        'ಪೋಷಕ ತಪಾಸಣಾ ನಮೂನೆಗಳು, ಘೋಷಣೆಗಳು, ಸರಕು ಪಟ್ಟಿಗಳು ಮತ್ತು ಬ್ಯಾಕೆಂಡ್ ಸಂಗ್ರಹಣೆಗೆ ಸಿದ್ಧವಾದ ಲಗತ್ತುಗಳು.',
      cashTitle: 'ನಗದು ದಾಖಲೆಗಳು',
      cashSubtitle:
        'ನಗದು-ಸಂಬಂಧಿತ ತಪಾಸಣಾ ಅಂಶಗಳ ತಟಸ್ಥ ದಾಖಲಾತಿ. ದಾಖಲಿಸಿದ ಮಾಹಿತಿಯು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಅಪರಾಧ ಅಥವಾ ಜಪ್ತಿ ಎಂದು ಸೂಚಿಸುವುದಿಲ್ಲ.',
      goodsTitle: 'ಸರಕು ದಾಖಲೆಗಳು',
      goodsSubtitle:
        'ವಾಹನ ತಪಾಸಣೆ ವೇಳೆ ಕಂಡುಬಂದ ಸರಕುಗಳ ವಾಸ್ತವಿಕ ದಾಖಲೆ. ಅಧಿಕೃತ ಪರಿಶೀಲನೆಯವರೆಗೆ ಎಲ್ಲಾ ದಾಖಲೆಗಳು ತಟಸ್ಥವಾಗಿರುತ್ತವೆ.',
      violationsTitle: 'ಉಲ್ಲಂಘನೆಗಳು',
      violationsSubtitle:
        'ದಾಖಲಾದ ಉಲ್ಲಂಘನೆ ಉಲ್ಲೇಖಗಳು, ಸಂಬಂಧಿತ ಚೆಕ್ ಪೋಸ್ಟ್‌ಗಳು, ತಪಾಸಣೆಗಳು ಮತ್ತು ಪರಿಶೀಲನಾ ಸ್ಥಿತಿಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.',
      incidentsTitle: 'ಘಟನೆಗಳು',
      incidentsSubtitle:
        'ಕ್ಷೇತ್ರ ಸೂಚನೆಗಳು, ಸಂಚಾರ ದಟ್ಟಣೆ, ಉಪಕರಣದ ಅಡಚಣೆ ಮತ್ತು ದಾಖಲಿತ ವಿವಾದಗಳನ್ನು ಒಳಗೊಂಡ ಘಟನೆ ನೋಂದಣಿ.',
      monitoringTitle: 'ನೇರ ಮೇಲ್ವಿಚಾರಣೆ',
      monitoringSubtitle:
        'FastAPI ಬ್ಯಾಕೆಂಡ್‌ನಿಂದ WebSocket ನವೀಕರಣಗಳಿಗೆ ಸಿದ್ಧವಾದ ಕಾರ್ಯಾಚರಣೆ ಚಟುವಟಿಕಾ ಹರಿವು.',
      analyticsTitle: 'ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ವರದಿಗಳು',
      analyticsSubtitle:
        'ಚೆಕ್ ಪೋಸ್ಟ್‌ಗಳು, ವಾಹನ ವರ್ಗಗಳು, ತಪಾಸಣಾ ಸ್ಥಿತಿ ಮತ್ತು ಕಂಡುಬಂದ ಅಂಶಗಳ ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ತುಲನಾತ್ಮಕ ವರದಿಗಳು.',
      notificationsTitle: 'ಅಧಿಸೂಚನೆಗಳು',
      notificationsSubtitle:
        'ಹೊಸ ತಪಾಸಣೆಗಳು, ಉಲ್ಲಂಘನೆಗಳು, ಘಟನೆಗಳು ಮತ್ತು ದಾಖಲೆ ಪರಿಶೀಲನೆಗೆ ಸಂಬಂಧಿಸಿದ ಕಾರ್ಯಾಚರಣೆ ಎಚ್ಚರಿಕೆಗಳು.',
      usersTitle: 'ಬಳಕೆದಾರ ನಿರ್ವಹಣೆ',
      usersSubtitle: 'ಇಲಾಖಾ ಖಾತೆಗಳು, ಹುದ್ದೆಗಳು, ನಿಯೋಜಿತ ಪಾತ್ರಗಳು ಮತ್ತು ಖಾತೆ ಸಕ್ರಿಯ ಸ್ಥಿತಿಯನ್ನು ನಿರ್ವಹಿಸಿ.',
      rolesTitle: 'ಪಾತ್ರ ಮತ್ತು ಅನುಮತಿಗಳು',
      rolesSubtitle: 'ಬ್ಯಾಕೆಂಡ್ ಅಧಿಕಾರ ನೀತಿಗೆ ಅನುಗುಣವಾಗಿ RBAC ಅನುಮತಿ ಪಟ್ಟಿಯನ್ನು ಹೊಂದಿಸಿ.',
      auditTitle: 'ಆಡಿಟ್ ಲಾಗ್‌ಗಳು',
      auditSubtitle:
        'ಲಾಗಿನ್ ಘಟನೆಗಳು, ದಾಖಲೆ ಬದಲಾವಣೆಗಳು, ಸ್ಥಿತಿ ನವೀಕರಣಗಳು ಮತ್ತು ಸೂಕ್ಷ್ಮ ಮಾಹಿತಿ ವೀಕ್ಷಣೆಯ ಕಾಲಾನುಕ್ರಮ ದಾಖಲೆ.',
      settingsTitle: 'ಸಂಯೋಜನೆಗಳು',
      settingsSubtitle:
        'ಕಾರ್ಯಕ್ಷೇತ್ರದ ಆದ್ಯತೆಗಳು, ಭಾಷೆ ಆಯ್ಕೆ, ಗೌಪ್ಯತೆ ಪೂರ್ವನಿಯೋಜನೆಗಳು ಮತ್ತು ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ದತ್ತಾಂಶ ನಿಯಂತ್ರಣಗಳು.',
      profileTitle: 'ಪ್ರೊಫೈಲ್ ಮತ್ತು ಸೆಷನ್',
      profileSubtitle: 'ಸಕ್ರಿಯ ಖಾತೆ ಮಾಹಿತಿ, ನಿಯೋಜಿತ ಚೆಕ್ ಪೋಸ್ಟ್‌ಗಳು ಮತ್ತು ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ಪಾತ್ರ ಬದಲಾವಣೆ.',
    },
  },
};
