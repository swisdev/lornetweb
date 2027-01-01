import { OWNER_EMAIL } from '../lib/constants'
import type { ActivityLogEntry, AdminGrant, Project } from '../types/lornet'

const nowIso = new Date().toISOString()

/**
 * Only real, verified deployments are included as initial entries.
 * All visit counts, ping states, and activity logs start at zero and are populated from live usage.
 */
export const INITIAL_PROJECTS: Project[] = [
  {
    id: 'prj_astrovision',
    slug: 'astrovision',
    title: 'AstroVision',
    url: 'https://swisdev.github.io/AstroVision/',
    description: 'Hosted web deployment on GitHub Pages.',
    category: 'Web Apps',
    status: 'Up',
    tags: ['Web', 'GitHub Pages'],
    accent: 'indigo',
    featured: true,
    version: 'v1.0',
    visits: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'prj_swism_portfolio',
    slug: 'swism-portfolio',
    title: 'Swism Portfolio',
    url: 'https://swisdev.github.io/swism-portfolio/',
    description: 'Personal portfolio website hosted on GitHub Pages.',
    category: 'Design Systems',
    status: 'Up',
    tags: ['Portfolio', 'GitHub Pages'],
    accent: 'cyan',
    featured: true,
    version: 'v1.0',
    visits: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'prj_lornetweb_repo',
    slug: 'lornetweb',
    title: 'Lornet Repository',
    url: 'https://github.com/swisdev/lornetweb',
    description: 'Source repository and deployment pipeline for the Lornet hub.',
    category: 'Developer Tools',
    status: 'Live',
    tags: ['Source', 'GitHub'],
    accent: 'pearl',
    featured: false,
    version: 'main',
    visits: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
]

export const INITIAL_ADMIN_GRANTS: AdminGrant[] = [
  {
    id: 'adm_owner',
    email: OWNER_EMAIL,
    label: 'Primary Owner',
    grantedBy: 'System',
    grantedAt: nowIso,
    lastActiveAt: nowIso,
    role: 'owner',
  },
]

export const INITIAL_ACTIVITY_LOG: ActivityLogEntry[] = []
