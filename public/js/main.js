/**
 * CampusConnect Homepage Interactions
 * - Responsive mobile drawer toggle
 * - Preview modal for planned modules (Phase 1)
 */

const PLANNED_MODULES = {
  login: {
    badge: 'Module 01 · Authentication',
    title: 'Student Login & Registration',
    route: '/login',
    description:
      'Upcoming authentication module backed by Express.js and MySQL for student registration, secure sign-in, and role-based access.',
  },
  dashboard: {
    badge: 'Module 02 · Personal Hub',
    title: 'Student Dashboard',
    route: '/dashboard',
    description:
      'Personalized student workspace summarizing club memberships, upcoming study sessions, mentorship requests, and campus notices.',
  },
  clubs: {
    badge: 'Module 03 · Communities',
    title: 'Clubs & Communities',
    route: '/clubs',
    description:
      'Browse student clubs, join interest-based communities, view event calendars, and collaborate with fellow members.',
  },
  'study-partners': {
    badge: 'Module 04 · Academic Collaboration',
    title: 'Study Partner Finder',
    route: '/study-partners',
    description:
      'Find study partners filtered by subject, course code, preferred study style, and campus schedule.',
  },
  mentorship: {
    badge: 'Module 05 · Guidance',
    title: 'Peer Mentorship',
    route: '/mentorship',
    description:
      'Connect junior and senior students for structured peer mentorship, academic advice, and career readiness.',
  },
  support: {
    badge: 'Module 06 · Wellbeing & Help',
    title: 'Campus Support Directory',
    route: '/support',
    description:
      'Searchable directory of campus counseling centers, academic advisors, medical helpdesks, and student support services.',
  },
  feedback: {
    badge: 'Module 07 · Safe Voice',
    title: 'Anonymous Feedback',
    route: '/feedback',
    description:
      'Privacy-preserving feedback form allowing students to submit campus improvement suggestions and concerns anonymously.',
  },
  admin: {
    badge: 'Module 08 · Administration',
    title: 'Admin Dashboard',
    route: '/admin',
    description:
      'Administrative panel to moderate clubs, manage campus support listings, and review incoming anonymous student feedback.',
  },
};

document.addEventListener('DOMContentLoaded', () => {
  const mobileToggle = document.getElementById('mobileToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const moduleModal = document.getElementById('moduleModal');
  const modalClose = document.getElementById('modalClose');
  const modalAcknowledge = document.getElementById('modalAcknowledge');
  const modalBadge = document.getElementById('modalBadge');
  const modalTitle = document.getElementById('modalTitle');
  const modalDesc = document.getElementById('modalDesc');
  const modalRoute = document.getElementById('modalRoute');

  let lastFocusedElement = null;

  function setDrawerOpen(isOpen) {
    if (!mobileToggle || !mobileDrawer) return;
    mobileToggle.setAttribute('aria-expanded', String(isOpen));
    mobileDrawer.hidden = !isOpen;
  }

  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener('click', () => {
      const isExpanded = mobileToggle.getAttribute('aria-expanded') === 'true';
      setDrawerOpen(!isExpanded);
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawerOpen(false));
    });
  }

  function openModulePreview(moduleKey) {
    const info = PLANNED_MODULES[moduleKey];
    if (!info || !moduleModal) return;

    lastFocusedElement = document.activeElement;
    modalBadge.textContent = info.badge;
    modalTitle.textContent = info.title;
    modalDesc.textContent = info.description;
    modalRoute.textContent = info.route;
    moduleModal.hidden = false;
    modalClose.focus();
  }

  function closeModulePreview() {
    if (!moduleModal || moduleModal.hidden) return;
    moduleModal.hidden = true;

    const url = new URL(window.location.href);
    if (url.searchParams.has('module')) {
      url.searchParams.delete('module');
      window.history.replaceState({}, '', url.pathname + url.hash);
    }

    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
    }
  }

  document.querySelectorAll('[data-module]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const moduleKey = link.getAttribute('data-module');
      if (moduleKey && PLANNED_MODULES[moduleKey]) {
        event.preventDefault();
        openModulePreview(moduleKey);
      }
    });
  });

  if (modalClose) {
    modalClose.addEventListener('click', closeModulePreview);
  }

  if (modalAcknowledge) {
    modalAcknowledge.addEventListener('click', closeModulePreview);
  }

  if (moduleModal) {
    moduleModal.addEventListener('click', (event) => {
      if (event.target === moduleModal) {
        closeModulePreview();
      }
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeModulePreview();
      setDrawerOpen(false);
    }
  });

  // Open preview automatically if redirected from a planned module URL
  const initialModule = new URLSearchParams(window.location.search).get('module');
  if (initialModule && PLANNED_MODULES[initialModule]) {
    openModulePreview(initialModule);
  }
});
