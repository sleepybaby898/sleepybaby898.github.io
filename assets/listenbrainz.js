const username = "josephlmaoo";
const limit = 6;

const grid = document.getElementById('lastfm-grid');
const fallbackCover = 'https://placehold.co/250x250';

async function findItunesCover(track) {
  const term = `${track.track_name} ${track.artist_name}`;
  const response = await fetch(`https://itunes.apple.com/search?media=music&entity=song&limit=1&term=${encodeURIComponent(term)}`);
  if (!response.ok) throw new Error(`iTunes Search API returned ${response.status}`);
  const data = await response.json();
  const artwork = data.results?.[0]?.artworkUrl100;
  return artwork ? artwork.replace(/100x100bb/, '600x600bb') : null;
}

if (grid) {
  fetch(`https://api.listenbrainz.org/1/user/${encodeURIComponent(username)}/listens?count=${limit}`)
    .then(response => {
      if (!response.ok) {
        throw new Error(`ListenBrainz API returned ${response.status}`);
      }
      return response.json();
    })
    .then(data => {
      const tracks = data?.payload?.listens;
      if (!Array.isArray(tracks)) {
        throw new Error('ListenBrainz response did not include a listens list');
      }

      grid.replaceChildren();
      tracks.forEach(listen => {
        const track = listen?.track_metadata;
        if (!track?.track_name || !track?.artist_name) return;

        const trackName = track.track_name.length > 27
          ? `${track.track_name.substring(0, 27)}...`
          : track.track_name;
        // ListenBrainz adds a resolved mapping to listen responses. Its CAA
        // release ID is more reliable than the unverified submitted ID.
        const releaseMbid = track.mbid_mapping?.caa_release_mbid
          || track.mbid_mapping?.release_mbid
          || track.additional_info?.release_mbid;
        const cover = releaseMbid
          ? `https://coverartarchive.org/release/${encodeURIComponent(releaseMbid)}/front-250`
          : null;

        const link = document.createElement('a');
        link.className = 'trackn';
        link.href = `https://listenbrainz.org/user/${encodeURIComponent(username)}`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';

        const img = document.createElement('img');
        img.className = 'trackImg';
        img.alt = `${track.track_name} cover`;
        let tryingItunes = false;
        const loadItunesCover = async () => {
          if (tryingItunes) {
            img.onerror = null;
            img.src = fallbackCover;
            return;
          }
          tryingItunes = true;
          try {
            img.src = await findItunesCover(track) || fallbackCover;
          } catch (error) {
            console.warn('Could not load cover from iTunes:', error);
            img.onerror = null;
            img.src = fallbackCover;
          }
        };
        img.onerror = loadItunesCover;
        if (cover) {
          img.src = cover;
        } else {
          loadItunesCover();
        }

        const name = document.createElement('p');
        name.className = 'trackName';
        name.textContent = trackName;

        const artist = document.createElement('p');
        artist.className = 'artistName';
        artist.textContent = track.artist_name;

        link.append(img, name, artist);
        grid.appendChild(link);
      });
    })
    .catch(error => {
      console.error('Could not load recent ListenBrainz listens:', error);
    });
}
