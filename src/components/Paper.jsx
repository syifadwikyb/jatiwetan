import InvitationLetter, { PORTRAIT, pageSize } from './InvitationLetter';

/**
 * Satu lembar A4.
 *  layout "full" -> A4 portrait, 1 surat
 *  layout "half" -> A4 landscape, 2 surat berdampingan (masing-masing seukuran A5),
 *                   dipotong di garis putus-putus tengah
 */
export default function Paper({ layout, data }) {
  const size = pageSize(layout);

  if (layout !== 'half') {
    return (
      <div style={{ width: size.w, height: size.h, background: '#fff', overflow: 'hidden' }}>
        <InvitationLetter data={data} />
      </div>
    );
  }

  const cellW = size.w / 2;
  const scale = cellW / PORTRAIT.w; // A4 -> A5 = ±0.707

  const cell = (
    <div style={{ width: cellW, height: size.h, overflow: 'hidden', position: 'relative' }}>
      <div
        style={{
          width: PORTRAIT.w,
          height: PORTRAIT.h,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        <InvitationLetter data={data} />
      </div>
    </div>
  );

  return (
    <div
      style={{
        width: size.w,
        height: size.h,
        background: '#fff',
        position: 'relative',
        display: 'flex',
        overflow: 'hidden',
      }}
    >
      {cell}
      {cell}
      <div
        style={{
          position: 'absolute',
          left: cellW,
          top: 12,
          bottom: 12,
          borderLeft: '1.5px dashed #9ca3af',
        }}
      />
    </div>
  );
}
