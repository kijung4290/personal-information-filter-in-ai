// 원본 압축 파일의 메타데이터, 그림, 숨겨진 수식 등을 복사하지 않고 가린 글자로만 새 문서를 구성한다.
(() => {
  const ui = globalThis.PromptShieldLocale, { t } = ui;
  const { columnName } = globalThis.PromptShieldFiles;
  const { replace, plan } = globalThis.PromptShieldReview;
  const { detect } = globalThis.PromptShieldDetector;
  const encoder = new TextEncoder();
  const table = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n;
  });
  const checksum = (bytes) => {
    let n = 0xffffffff;
    for (const b of bytes) n = table[(n ^ b) & 255] ^ (n >>> 8);
    return (n ^ 0xffffffff) >>> 0;
  };
  // 외부 모듈 없이 압축하지 않은 표준 ZIP으로 묶는다.
  function zip(entries) {
    const files = [], directory = [];
    let pos = 0, size = 0;
    const header = (n, signature) => {
      const v = new DataView(new ArrayBuffer(n));
      v.setUint32(0, signature, true); return v;
    };
    if (entries.length >= 65535) throw new Error(t('시트가 너무 많습니다.'));
    for (const [path, xml] of entries) {
      const name = encoder.encode(path), data = encoder.encode(xml), crc = checksum(data);
      const local = header(30, 0x04034b50), dir = header(46, 0x02014b50);
      dir.setUint16(4, 20, true); dir.setUint32(42, pos, true);
      for (const [h, at] of [[local, 4], [dir, 6]]) {
        h.setUint16(at, 20, true);
        h.setUint16(at + 8, 33, true);
        h.setUint32(at + 10, crc, true);
        h.setUint32(at + 14, data.length, true); h.setUint32(at + 18, data.length, true);
        h.setUint16(at + 22, name.length, true);
      }
      files.push(local, name, data); directory.push(dir, name);
      pos += 30 + name.length + data.length; size += 46 + name.length;
    }
    const end = header(22, 0x06054b50);
    end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true);
    end.setUint32(12, size, true); end.setUint32(16, pos, true);
    return new Blob([...files, ...directory, end], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const escape = (value) => value.replace(/[\0-\x08\x0b\x0c\x0e-\x1f]/g, '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  function workbook(grids) {
    // 아래 주소는 XML 이름 공간 식별자다. 실제 통신에는 쓰이지 않는다.
    const ns = 'http://schemas.openxmlformats.org', main = ns + '/spreadsheetml/2006/main';
    const rel = ns + '/officeDocument/2006/relationships', pkg = ns + '/package/2006';
    const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    const parts = [], entries = [], links = [], sheets = [];
    grids.forEach((grid, i) => {
      const id = i + 1, path = `worksheets/sheet${id}.xml`;
      const rows = grid.map(({ number, cells }) => {
        if (number > 1048576 || !Number.isInteger(number) || number < 1) throw new Error(t('시트 행 범위를 확인하세요.'));
        const columns = cells.map((value, col) => {
          if (value.length > 32767) throw new Error(t('너무 긴 셀이 있습니다. 텍스트로 저장하세요.'));
          return value ? `<c r="${columnName(col)}${number}" t="inlineStr"><is><t xml:space="preserve">${escape(value)}</t></is></c>` : '';
        }).join('');
        return `<row r="${number}">${columns}</row>`;
      }).join('');
      entries.push(['xl/' + path, `<worksheet xmlns="${main}"><sheetData>${rows}</sheetData></worksheet>`]);
      sheets.push(`<sheet name="${ui.english ? 'Sheet' : '시트'}${id}" sheetId="${id}" r:id="rId${id}"/>`);
      links.push(`<Relationship Id="rId${id}" Type="${rel}/worksheet" Target="${path}"/>`);
      parts.push(`<Override PartName="/xl/${path}" ContentType="${mime}worksheet+xml"/>`);
    });
    if (!sheets.length) throw new Error(t('읽을 수 있는 시트가 없습니다.'));
    return zip([
      ['[Content_Types].xml', `<Types xmlns="${pkg}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${mime}sheet.main+xml"/>${parts.join('')}</Types>`],
      ['_rels/.rels', `<Relationships xmlns="${pkg}/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `<workbook xmlns="${main}" xmlns:r="${rel}"><sheets>${sheets.join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `<Relationships xmlns="${pkg}/relationships">${links.join('')}</Relationships>`],
      ...entries,
    ]);
  }
  function csv(source, delimiter) {
    // 따옴표 안의 줄바꿈과 쉼표를 보존하고, 수식으로 실행될 수 있는 값은 글자로 만든다.
    let field = '', quoted = false, out = '';
    const flush = () => {
      const safe = /^[\s\uFEFF]*[=+\-@＝＋－＠]/.test(field) ? "'" + field : field;
      out += '"' + safe.replaceAll('"', '""') + '"'; field = '';
    };
    for (let i = 0; i < source.length; i++) {
      const c = source[i];
      if (c === '"') {
        if (quoted && source[i + 1] === '"') { field += '"'; i++; }
        else if (quoted || !field) quoted = !quoted;
        else field += c;
      } else if (!quoted && (c === delimiter || c === '\n' || c === '\r')) {
        flush();
        out += c === delimiter ? delimiter : '\r\n';
        if (c === '\r' && source[i + 1] === '\n') i++;
      } else field += c;
    }
    if (quoted) throw new Error(t('따옴표가 닫히지 않았습니다. 텍스트로 저장하세요.'));
    if (field || !/[\r\n]$/.test(source)) flush();
    return out;
  }
  function prepare(data, custom = []) {
    // 내보낼 때는 예외와 꺼진 검사를 적용하지 않는다.
    const options = { custom, welfare: true, sensitiveAlone: true };
    const changes = plan(detect(data.text, options)).changes;
    const text = replace(data.text, changes);
    const remaining = detect(text, options);
    let cursor = 0;
    const grids = data.grids?.map((grid) => grid.map(({ start, end, number }) => {
      while (changes[cursor]?.end <= start) cursor++;
      const row = [];
      for (let j = cursor; j < changes.length && changes[j].start < end; j++) {
        const change = changes[j];
        row.push({ ...change, start: Math.max(0, change.start - start), end: Math.min(end, change.end) - start,
          value: data.text.slice(Math.max(start, change.start), Math.min(end, change.end)) });
      }
      const cells = replace(data.text.slice(start, end), row).split('\t');
      return { number, cells };
    }));
    return { text, grids, changes, remaining };
  }
  function build(result, format) {
    if (result.remaining.length) throw new Error(t('검출된 값이 남아 있습니다. 원본을 확인하세요.'));
    if (format === 'xlsx') return workbook(result.grids);
    const text = format === 'txt' ? result.text : csv(result.text, format === 'csv' ? ',' : '\t');
    return new Blob(['\uFEFF', text], { type: 'text/plain;charset=utf-8' });
  }
  globalThis.PromptShieldExport = { prepare, build };
})();
