/* Scene 07: Paint. 10 s. Two curtain coats with a dryer between. */
(function () {
  SM.coatScene({ id: '07', seed: 707, step: 7, title: 'PAINT', sample: 'PAINT SAMPLE', tag: 'TWO PROTECTIVE LAYERS', dur: 10,
    copy: 'Two layers of protective paint is coated.',
    pre: ['#e9d9b8', '#aeb6bc', '#b8743a'], coats: [{ nx: 620, col: '#8a5a48', paint: true, label: 'PRIMER CURTAIN' }, { nx: 1100, col: '#59372e', paint: true, label: 'SECOND COAT CURTAIN' }] });
})();
