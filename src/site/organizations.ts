export interface OrganizationPresentation {
  url?: string;
  mark?: {
    src: string;
    halfMarkClearance?: boolean;
  };
}

export const employerOrganizations: Readonly<Partial<Record<string, OrganizationPresentation>>> = {
  'initia-labs': {
    url: 'https://initia.xyz/',
    mark: { src: '/organization-marks/initia-labs.png' },
  },
  'alles-labs': {
    url: 'https://www.alleslabs.com/',
    mark: { src: '/organization-marks/alles-labs.svg' },
  },
  'terraform-labs': {
    url: 'https://www.terra.money/',
    mark: { src: '/organization-marks/terraform-labs.png' },
  },
  'band-protocol': {
    url: 'https://www.bandprotocol.com/',
    mark: { src: '/organization-marks/band-protocol.svg', halfMarkClearance: true },
  },
  pagebites: {
    url: 'https://imo.im/',
    mark: { src: '/organization-marks/pagebites.jpg' },
  },
};

export const institutionOrganizations: Readonly<Partial<Record<string, OrganizationPresentation>>> = {
  'University of Wisconsin–Madison': {
    url: 'https://www.wisc.edu/',
    mark: { src: '/organization-marks/education.svg' },
  },
};
