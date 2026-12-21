const username = "josephlmaoo";
const limit = 6;

fetch(`https://api.listenbrainz.org/1/user/${username}/listens?count=${limit}`)
  .then(response => {
    if (!response.ok) {
      throw new Error(`ListenBrainz API error: ${response.status}`);
    }
    return response.json();
  })
  .then(data => {
    const grid = document.getElementById('lastfm-grid');
    const tracks = data.payload.listens;

    grid.innerHTML = '';

    tracks.forEach(listen => {
      const track = listen.track_metadata;

      const trackName = track.track_name.length > 27
        ? track.track_name.substring(0, 27) + '...'
        : track.track_name;

      const artistName = track.artist_name;

      const releaseMbid = track.additional_info?.release_mbid;

      const cover = releaseMbid
        ? `https://coverartarchive.org/release/${releaseMbid}/front-250`
        : 'https://placehold.co/125x125';

      const a = document.createElement('a');
      a.className = 'trackn';
      a.href = `https://listenbrainz.org/user/${username}`;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';

      const img = document.createElement('img');
      img.className = 'trackImg';
      img.src = cover;
      img.alt = `${track.track_name} cover`;
      img.onerror = () => {
        img.src = 'https://placehold.co/125x125';
      };

      const namep = document.createElement('p');
      namep.className = 'trackName';
      namep.textContent = trackName;

      const artistp = document.createElement('p');
      artistp.className = 'artistName';
      artistp.textContent = artistName;

      a.append(img, namep, artistp);
      grid.appendChild(a);
    });
  })
  .catch(err => console.error('damnnnnnn: ', err));
