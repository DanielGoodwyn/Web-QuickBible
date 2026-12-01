<?php
// Development server only. Never uploaded to production.
if (PHP_SAPI !== 'cli-server') { http_response_code(404); exit; }
return false;
