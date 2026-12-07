import { useEffect, useMemo } from 'react';
import { createOrganSurfaceMaps } from '../utils/canvasTextures';
import type { OrganFinish, OrganSurface } from '../utils/canvasTextures';

export function useOrganSurface(surface: OrganSurface, finish: OrganFinish, variant = 0) {
  const maps = useMemo(() => finish === 'clean' ? undefined : createOrganSurfaceMaps(surface, finish, variant),
    [surface, finish, variant]);
  useEffect(() => () => {
    maps?.map.dispose();
    maps?.roughnessMap.dispose();
    maps?.bumpMap.dispose();
  }, [maps]);
  return maps;
}
