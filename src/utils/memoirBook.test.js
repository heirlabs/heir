import { describe, expect, it } from 'vitest';
import {
  buildMemoirSessionSyncPayload,
  normalizeIpfsAssetUrl,
  normalizeMemoirBookSessionMedia
} from './memoirBook';

describe('memoirBook utilities', () => {
  it('normalizes legacy API IPFS URLs to the public gateway', () => {
    expect(normalizeIpfsAssetUrl('https://api.heir.es/ipfs/QmLegacyHash123')).toBe(
      'https://gateway.pinata.cloud/ipfs/QmLegacyHash123'
    );
  });

  it('normalizes cover and story photo URLs inside memoir sessions', () => {
    const session = {
      sessionId: 'session-1',
      personalInfo: {
        coverPhotoUrl: 'ipfs://bafyCoverHash',
        coverPhotoIpfsHash: 'bafyCoverHash'
      },
      stories: {
        childhood: {
          photos: [
            {
              url: 'https://api.heir.es/ipfs/bafyStoryHash',
              ipfsHash: 'bafyStoryHash'
            }
          ]
        }
      }
    };

    expect(normalizeMemoirBookSessionMedia(session)).toEqual({
      sessionId: 'session-1',
      personalInfo: {
        coverPhotoUrl: 'https://gateway.pinata.cloud/ipfs/bafyCoverHash',
        coverPhotoIpfsHash: 'bafyCoverHash'
      },
      stories: {
        childhood: {
          photos: [
            {
              url: 'https://gateway.pinata.cloud/ipfs/bafyStoryHash',
              ipfsHash: 'bafyStoryHash'
            }
          ]
        }
      }
    });
  });

  it('builds a server sync payload without local-only client metadata', () => {
    expect(buildMemoirSessionSyncPayload({
      sessionId: 'local-session',
      localOnly: true,
      currentStep: 3,
      completedSteps: [1, 2],
      personalInfo: { fullName: 'Ada' }
    })).toEqual({
      currentStep: 3,
      completedSteps: [1, 2],
      personalInfo: { fullName: 'Ada' }
    });
  });
});
