// Supabase project keys. The anon key is meant to be public; never put the service role key here.
window.JEMS_CONFIG = { url: 'https://fkjntouxgqbkcitmooyn.supabase.co', key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZram50b3V4Z3Fia2NpdG1vb3luIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1ODE0MjYsImV4cCI6MjExMjE1NzQyNn0.fM14GuuDdchN1O2n14DeFFmrYiCcBGMwyscFvrpSINc' };
// Loads the QR payments module after the page and the data layer are ready.
window.addEventListener('load', function () { var s = document.createElement('script'); s.src = 'payments.js'; document.body.appendChild(s); });
