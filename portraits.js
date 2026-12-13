(() => {
  const panel = document.getElementById('portraits');
  const { person, angle } = panel.querySelector('form').elements;
  const query = new URLSearchParams(location.search);
  function choose(select) {
    const saved = query.get(select.name);
    if (Array.from(select.options).some(option => option.value === saved)) select.value = saved;
  }
  choose(person);
  choose(angle);
  function refresh() {
    const who = person.selectedOptions[0].textContent;
    const view = angle.selectedOptions[0].textContent;
    panel.querySelector('output').textContent = who + ' · ' + view;
    for (const link of panel.querySelectorAll('[data-plate]')) {
      const variant = link.dataset.plate;
      const src = 'media/' + (link.dataset.folder || 'sitting') + '/' + person.value + '-' + angle.value + '-' + variant + '.jpg';
      const face = link.querySelector('img');
      face.alt = who + ' · ' + view + ' · ' + variant;
      face.src = link.href = src;
    }
    const url = new URL(location.href);
    url.hash = 'portraits';
    url.searchParams.set('person', person.value);
    url.searchParams.set('angle', angle.value);
    panel.querySelector('[data-share]').href = url.href;
  }
  panel.querySelector('form').addEventListener('change', refresh);
  panel.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    refresh();
  });
  refresh();
  panel.querySelector('form').hidden = false;
  panel.querySelector('[data-share]').hidden = false;
})();
