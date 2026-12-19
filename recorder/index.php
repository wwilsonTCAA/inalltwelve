<?php
// The recorder (docs/RECORDER-PLAN.md): four-track voice notes. Record a take, record up to three more over it, bring in
// voice memos and other audio files, mix, download. Open to everyone, no account: every recording stays in the
// visitor's own browser (IndexedDB), so nothing is uploaded or stored on our server (Will, Dec 19).
// recorder/recorder.js runs it; assets/take-player.js decodes and writes WAV files.
require __DIR__ . '/../app/bootstrap.php';
page_top('Recorder'); ?>
<link rel="stylesheet" href="recorder.css?v=2">
<div id="rc" class="rc">
  <p class="muted">Loading the recorder…</p>
</div>
<noscript><p>The recorder needs JavaScript.</p></noscript>
<script src="/assets/take-player.js?v=2"></script>
<script src="recorder.js?v=2"></script>
<?php page_bottom();
