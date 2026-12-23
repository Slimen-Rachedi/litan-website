const en = {
  nav: {
    home: 'Home', about: 'The lab', teams: 'Teams', members: 'People', publications: 'Publications',
    news: 'News', events: 'Events', projects: 'Projects', equipment: 'Facilities', offers: 'Positions',
    links: 'Useful links', contact: 'Contact', login: 'Sign in', logout: 'Sign out', mySpace: 'My space',
    admin: 'Admin', search: 'Search…', menu: 'Menu'
  },
  common: {
    loading: 'Loading…', seeAll: 'See all', readMore: 'Read more', save: 'Save', cancel: 'Cancel',
    delete: 'Delete', edit: 'Edit', add: 'Add', create: 'Create', close: 'Close', back: 'Back', yes: 'Yes', no: 'No',
    all: 'All', allF: 'All', none: 'No results', search: 'Search', filter: 'Filter', saved: 'Saved ✓',
    confirmDelete: 'Confirm deletion?', team: 'Team', year: 'Year', type: 'Type', author: 'Author', date: 'Date',
    location: 'Location', status: 'Status', actions: 'Actions', email: 'Email', name: 'Name', message: 'Message', send: 'Send',
    noTeam: 'No team', lab: 'Laboratory', download: 'Download', public: 'Public', internal: 'Members', private: 'Private',
    error: 'Something went wrong', required: 'required', fr: 'French', en: 'English'
  },
  home: {
    latestNews: 'Latest news', latestPubs: 'Latest publications', upcoming: 'Upcoming events',
    ourTeams: 'Our teams', discover: 'Discover the lab', joinUs: 'Open positions',
    stats: { members: 'members', teams: 'teams', publications: 'publications', projects: 'projects' }
  },
  about: { title: 'The laboratory', mission: 'Our mission', director: 'Direction', organisation: 'Organisation' },
  contact: { title: 'Contact', subtitle: 'A question, a collaboration? Write to us.', subject: 'Subject', sent: 'Thank you! Your message has been sent.', address: 'Address', phone: 'Phone' },
  teams: { title: 'Research teams', leader: 'Team leader', axes: 'Research topics', members: 'Members', publications: 'Publications', projects: 'Projects', news: 'News', memberCount: '{n} members', editTeam: 'Manage team' },
  members: {
    title: 'People directory', permanent: 'Permanent', associate: 'Associates', searchPh: 'Name, research area…',
    areas: 'Research interests', links: 'Links', contact: 'Contact', works: 'Work', education: 'Education', experience: 'Experience',
    cv: 'CV (PDF)', cvClassic: 'Classic template', cvModern: 'Modern template', restricted: 'This profile is visible to signed-in members only.',
    categories: { 'enseignant-chercheur': 'Faculty', doctorant: 'PhD student', enseignant: 'Lecturer', chercheur: 'Researcher', professionnel: 'Professional', autre: 'Other' },
    kinds: { project: 'Project', internship: 'Internship', supervision: 'Supervision', teaching: 'Teaching', other: 'Other' },
    ongoing: 'ongoing', done: 'completed'
  },
  pubs: {
    title: 'Publications', exportBib: 'Export BibTeX', searchPh: 'Title, author, venue…', count: '{n} publication(s)',
    types: { article: 'Journal article', conference: 'Conference', chapter: 'Book chapter', book: 'Book', thesis: 'Thesis', report: 'Report', preprint: 'Preprint', other: 'Other' },
    abstract: 'Abstract', bibtex: 'BibTeX'
  },
  news: { title: 'News', empty: 'No news yet.' },
  events: {
    title: 'Events calendar', upcoming: 'Upcoming', past: 'Past', speaker: 'Speaker',
    types: { seminar: 'Seminar', workshop: 'Workshop', defense: 'Defense', conference: 'Conference', other: 'Other' }
  },
  projects: {
    title: 'Research projects', funding: 'Funding', partners: 'Partners', period: 'Period',
    status: { ongoing: 'Ongoing', done: 'Completed', planned: 'Planned' }
  },
  equipment: {
    title: 'Equipment and facilities', specs: 'Specifications', quantity: 'Quantity', reserve: 'Book',
    reserveSoon: 'Booking coming soon', reserveMembers: 'Booking is reserved to lab members',
    categories: { robot: 'Robots', drone: 'Drones', computing: 'Computing', iot: 'IoT', sensor: 'Sensors', software: 'Software', other: 'Other' }
  },
  offers: {
    title: 'Internships, final-year projects and PhD positions', supervisor: 'Supervisor', duration: 'Duration', deadline: 'Deadline',
    requirements: 'Requirements', contactSupervisor: 'Contact the supervisor', apply: 'Apply online', applyTitle: 'Apply',
    cvPdf: 'CV (PDF, max 5 MB)', applied: 'Application sent!', empty: 'No open positions at the moment.',
    types: { internship: 'Internship', pfe: 'Final-year project', thesis: 'PhD', postdoc: 'Post-doc' },
    status: { pending: 'Awaiting approval', approved: 'Published', rejected: 'Rejected', expired: 'Expired' }
  },
  links: { title: 'Useful links', membersOnly: 'Members only' },
  search: { title: 'Search', results: 'Results for “{q}”', min: 'Type at least 2 characters.' },
  auth: {
    title: 'Members area', google: 'ESTIN members sign in with their Google @{domain} account.',
    or: 'or', external: 'External associate members', password: 'Password', login: 'Sign in',
    pendingTitle: 'Access request', pendingText: 'Your @{domain} account is not yet authorised. Tell us briefly who you are: the lab direction will review your request.',
    pendingSent: 'Your request has been recorded. You will be able to sign in once approved.',
    alreadyRequested: 'A request has already been sent and is under review.',
    justification: 'Your position and relationship with the lab', wantedTeam: 'Requested team',
    activateTitle: 'Activate my account', activateText: 'Choose a password (at least 10 characters).', confirm: 'Confirm password',
    mismatch: 'Passwords do not match', noGoogle: 'Google sign-in is not configured (GOOGLE_CLIENT_ID).'
  },
  space: {
    title: 'My space', profile: 'My profile', myPubs: 'My publications', myOffers: 'My positions', myTeam: 'My team',
    review: 'Positions to review', content: 'Team content', password: 'Password', viewProfile: 'View my public profile',
    visibility: 'Visibility', visibilityHelp: 'For each item, choose who can see it: everyone, signed-in members, or only you (Law 18-07).',
    identity: 'Identity', photo: 'Photo', changePhoto: 'Change photo', grade: 'Position', bio: 'About', bioEn: 'About (English)',
    phone: 'Phone', office: 'Office', areasHelp: 'comma-separated', wholeProfile: 'Whole profile in the directory',
    addWork: 'Add work', addEntry: 'Add entry', itemTitle: 'Title', institution: 'Institution', start: 'Start', end: 'End',
    description: 'Description', importDoi: 'Import by DOI', importOrcid: 'Import from ORCID', manual: 'Manual entry',
    preview: 'Preview', importSelected: 'Import selection', alreadyIn: 'already in', authorsHelp: 'Comma-separated authors. Lab members are matched automatically.',
    venue: 'Journal / conference', newOffer: 'New position', applications: 'Applications', approve: 'Approve', reject: 'Reject',
    teamPage: 'Team page', manageMembers: 'Team members', addMember: 'Add a member'
  },
  admin: {
    title: 'Administration', dashboard: 'Dashboard', users: 'Accounts', teams: 'Teams', content: 'Content', links: 'Useful links',
    messages: 'Messages', settings: 'Site settings', report: 'Annual report', generateReport: 'Generate PDF report',
    pending: 'Pending requests', approve: 'Approve', reject: 'Reject', disable: 'Disable', enable: 'Enable',
    invite: 'Add / invite a member', inviteHelp: '@estin.dz address: the account is pre-authorised (Google sign-in). Other address: an activation link is generated for the associate.',
    inviteLink: 'Activation link to send', merge: 'Merge into…', archive: 'Archive', archived: 'archived',
    role: 'Role', roles: { member: 'Member', director: 'Director', admin: 'Administrator' }, memberType: 'Type',
    statuses: { pending: 'Pending', active: 'Active', rejected: 'Rejected', disabled: 'Disabled' },
    pubsByYear: 'Publications per year', pubsByTeam: 'Publications per team', membersByCategory: 'Members by category',
    journal: 'Event log', refresh: 'Refresh', event: 'Event', actor: 'Actor', target: 'Object', eventsCount: 'recorded events',
    journalHelp: 'Every important action publishes an event on the site bus: it is recorded here, then delivered to subscribers (in-app notifications and emails).',
    unread: 'unread', pendingOffers: 'positions to review', pendingUsers: 'accounts to review'
  },
  notif: {
    title: 'Notifications', readAll: 'Mark all as read', seeAll: 'See all notifications', empty: 'No notifications.',
    unread: 'Unread', markRead: 'Mark as read', markUnread: 'Mark as unread',
    emailPref: 'Also receive my notifications by email',
    emailOn: 'Email delivery is enabled on this site.', emailOff: 'Email delivery is not configured yet (SMTP server): only in-app notifications are sent.'
  },
  footer: { rights: 'All rights reserved', privacy: 'Personal data: each member controls the visibility of their information (Law 18-07).' }
};

export default en;
