/* Scene 07 isometric: Paint. 10 s. */
(function () {
  SM.iso.coatScene({ id: '07i', seed: 707, step: 7, title: 'PAINT', sample: 'PAINT SAMPLE', tag: 'TWO PROTECTIVE LAYERS', dur: 10,
    copy: 'Two layers of protective paint is coated.',
    pre: ['#e9d9b8', '#aeb6bc', '#b8743a'],
    coats: [{ nx: 263, col: '#8a5a48', label: 'PRIMER CURTAIN', paint: true }, { nx: 516, col: '#59372e', label: 'SECOND COAT CURTAIN', paint: true }] });
})();
