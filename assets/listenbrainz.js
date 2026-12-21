const username = "josephlmaoo";
const limit = 6;

const grid = document.getElementById('lastfm-grid');
const fallbackCover = 'https://placehold.co/250x250';
let deezerCallbackId = 0;

function findDeezerCover(track) {
  return new Promise((resolve, reject) => {
    const callbackName = `listenCoverCallback${++deezerCallbackId}`;
    const script = document.createElement('script');
    const query = `track:"${track.track_name}" artist:"${track.artist_name}"`;
    const timeout = window.setTimeout(() => finish(new Error('Deezer cover lookup timed out')), 10000);

    function finish(error, cover) {
      window.clearTimeout(timeout);
      delete window[callbackName];
      script.remove();
      if (error) reject(error);
      else resolve(cover || null);
    }

    window[callbackName] = data => {
      const cover = data?.data?.[0]?.album?.cover_xl
        || data?.data?.[0]?.album?.cover_big;
      finish(null, cover);
    };
    script.onerror = () => finish(new Error('Deezer cover lookup failed'));
    script.src = `https://api.deezer.com/search?output=jsonp&callback=${callbackName}&q=${encodeURIComponent(query)}`;
    document.head.appendChild(script);
  });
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
        const link = document.createElement('a');
        link.className = 'trackn';
        link.href = `https://listenbrainz.org/user/${encodeURIComponent(username)}`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';

        const img = document.createElement('img');
        img.className = 'trackImg';
        img.alt = `${track.track_name} cover`;
        const loadDeezerCover = async () => {
          try {
            const cover = await findDeezerCover(track);
            img.onerror = () => {
              img.onerror = null;
              img.src = fallbackCover;
            };
            img.src = cover || fallbackCover;
          } catch (error) {
            console.warn('Could not load cover from Deezer:', error);
            img.onerror = null;
            img.src = fallbackCover;
          }
        };
        img.onerror = () => {
          img.onerror = null;
          loadDeezerCover();
        };
        loadDeezerCover();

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
