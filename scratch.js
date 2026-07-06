const ytdl = require('youtube-dl-exec');
ytdl(`ytsearch10:test`, {
  flatPlaylist: true,
  dumpSingleJson: true,
  skipDownload: true,
}).then(console.log).catch(e => {
  console.error("ERROR OCCURRED");
  console.error(e);
});
