export interface OrganizationPresentation {
  url?: string;
  mark?: {
    src: string;
    halfMarkClearance?: boolean;
  };
}

export const employerOrganizations: Readonly<Partial<Record<string, OrganizationPresentation>>> = {
  'initia-labs': { url: 'https://initia.xyz/' },
  'alles-labs': {
    url: 'https://www.alleslabs.com/',
    mark: { src: '/organization-marks/alles-labs.svg' },
  },
  'terraform-labs': { url: 'https://www.terra.money/' },
  'band-protocol': {
    url: 'https://www.bandprotocol.com/',
    mark: { src: '/organization-marks/band-protocol.svg', halfMarkClearance: true },
  },
};

export const institutionOrganizations: Readonly<Partial<Record<string, OrganizationPresentation>>> = {
  'University of Wisconsin–Madison': {
    url: 'https://www.wisc.edu/',
    mark: { src: '/organization-marks/education.svg' },
  },
};
