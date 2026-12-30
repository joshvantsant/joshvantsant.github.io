/**
 * Experience timeline, newest first.
 *
 * Each row is one step on the line. Roles in the same row happened at the same time.
 *   left    education and research
 *   right   industry
 *   centre  anything that is neither
 *
 * Cards are in date order but deliberately not to scale.
 *
 * PHOTOS: put a picture in src/assets/experience/ named after the role's id, for example
 * isispace.jpg (jpg, jpeg, png or webp). It appears by itself. Without one, an icon is shown.
 * Two photos side by side (centre cards): canada-1.jpg and canada-2.jpg.
 * A logo instead of a photo: logos/isispace-light.webp and logos/isispace-dark.webp, transparent.
 *
 * PROJECTS: list slugs from projects.ts, or 'shoe' for the tile that is still in progress. Tapping the card then brings it to the top with those projects below.
 */
export type RoleKind = 'education' | 'research' | 'industry' | 'overseas';

export interface Role {
  id: string;
  kind: RoleKind;
  title: string;
  organisation: string;
  period: string;
  description: string;
  projects?: string[];
  /** A role that was part of this one, shown inside the same card. */
  within?: Role;
  /** CSS object-position, if the photo needs a different crop. */
  photoPosition?: string;
}

export interface TimelineRow {
  left?: Role[];
  right?: Role[];
  centre?: Role;
}

export const timeline: TimelineRow[] = [
  {
    left: [
      {
        id: 'researcher',
        kind: 'research',
        title: 'Researcher',
        organisation: 'TU Delft · Industrial Design Engineering',
        period: '2026 – present',
        description: 'Computational design and testing of mechanical metamaterials for 3D-printed footwear, with Dr. Jun Wu.',
        projects: ['shoe'],
      },
    ],
  },
  {
    left: [
      {
        id: 'research-assistant',
        kind: 'research',
        title: 'Research Assistant',
        organisation: 'TU Delft · BioMorphic Intelligence Lab',
        period: '2025 – 2026',
        description: 'Development of soft robotic grippers and bio-inspired systems for adaptive manipulation.',
        projects: ['microspine_gripper', 'soft-space-gripper'],
        photoPosition: '50% 80%',
      },
    ],
    right: [
      {
        id: 'isispace',
        kind: 'industry',
        title: 'Space & Mechanical Design Engineer',
        organisation: 'ISISpace',
        period: '2025',
        description: 'Assembly and integration testing of satellite deployer systems, with Python control and data logging for thermal chamber tests.',
      },
    ],
  },
  {
    left: [
      {
        id: 'msc',
        kind: 'education',
        title: 'MSc in Mechanical Engineering',
        organisation: 'TU Delft',
        period: '2022 – 2024',
        description: 'Specialisation in BioMechanical Design and master thesis on compliant mechanisms.',
        projects: [
          'compliant-chronograph',
          'honours-project',
          'joint-industry-project',
          'master-design-project-biomechatronics',
          'medical-device-prototyping',
        ],
        within: {
          id: 'thesis',
          kind: 'research',
          title: 'Thesis Project',
          organisation: 'Flexous',
          period: '2023 – 2024',
          description: 'Development of compliant chronograph mechanism for a mechanical watch.',
          projects: ['compliant-chronograph'],
        },
      },
    ],
  },
  {
    right: [
      {
        id: 'hospital',
        kind: 'industry',
        title: 'Engineering Consultant & Project Manager',
        organisation: 'Health New Zealand | Te Whatu Ora Te Matau a Māui',
        period: '2020 – 2022',
        description: "Provided engineering skills and project management for multiple projects at the main hospital in Hawke's Bay.",
        projects: ['hawkes-bay-healthcare-project-management'],
      },
    ],
  },
  {
    centre: {
      id: 'canada',
      kind: 'overseas',
      title: 'Overseas Experience',
      organisation: 'Whistler Blackcomb, Canada',
      period: '2019 – 2020',
      description: 'Supervisor rental technician.',
    },
  },
  {
    right: [
      {
        id: 'brevity',
        kind: 'industry',
        title: 'Mechanical Design Consultant',
        organisation: 'Brevity',
        period: '2018 – 2019',
        description: 'Designed, managed, and delivered multiple mechanical projects across industries and cities in New Zealand.',
        projects: ['bvt-mechanical-engineering'],
      },
    ],
  },
  {
    left: [
      {
        id: 'be-hons',
        kind: 'education',
        title: 'BE(Hons) in Mechatronics Engineering',
        organisation: 'University of Canterbury',
        period: '2014 – 2018',
        description: 'Specialisation in robotics and bachelor thesis on medical device design.',
        projects: ['robocup', 'uniweld'],
      },
    ],
    right: [
      {
        id: 'professional-internship',
        kind: 'industry',
        title: 'Professional Internship',
        organisation: 'Vector AMS · Christchurch, New Zealand',
        period: '2017',
        description: 'Designed and assembled signal testers for smart meter installations, from circuit board to enclosure.',
      },
      {
        id: 'practical-internship',
        kind: 'industry',
        title: 'Practical Internship',
        organisation: 'Uniweld · Christchurch, New Zealand',
        period: '2015',
        description: 'Hands-on workshop experience in fabrication, welding and wire forming.',
        projects: ['uniweld'],
      },
    ],
  },
];
