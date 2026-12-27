// The colored block you click grows into the header of the page it opens.
// Browsers without page transitions follow the link as usual.
document.querySelectorAll('.card, .chip, .next').forEach((link) => {
  link.addEventListener('click', () => { link.style.viewTransitionName = 'project'; });
});
// Coming back with the browser's Back button must not leave the name on an old block.
addEventListener('pageshow', () => {
  document.querySelectorAll('.card, .chip, .next').forEach((link) => { link.style.viewTransitionName = ''; });
});
