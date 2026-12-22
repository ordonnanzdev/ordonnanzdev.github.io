import data from './data/project.generated.json';

type DesktopRelease = {
  tag: string;
  date: string;
  url: string;
  packages: Array<{
    platform: string;
    arch: string;
    extension: string;
    url: string;
    size: number;
    sha256: string | null;
  }>;
  updates?: string[];
};

export const release = data.release as DesktopRelease | null;
export const releasesUrl = data.repoUrl + '/releases';
