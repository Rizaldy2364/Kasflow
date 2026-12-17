import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Pending, SkeletonRows, stagger } from "./motion";

it("menyediakan satu status untuk lima baris skeleton tanpa nominal", () => {
  const html = renderToStaticMarkup(<SkeletonRows />);
  expect(html.match(/role="status"/g)).toHaveLength(1);
  expect(html.match(/h-\[52px\]/g)).toHaveLength(5);
  expect(html).not.toContain("Rp");
});

it("membatasi jeda pada delapan baris pertama", () => {
  expect(stagger(0).style).toEqual({ "--index": 0 });
  expect(stagger(7).style).toEqual({ "--index": 7 });
  expect(stagger(8)).toEqual({});
});

it("memberi label pembaca layar dan spinner pada tombol sibuk", () => {
  const html = renderToStaticMarkup(<button disabled><Pending>Menyimpan</Pending></button>);
  expect(html).toContain("disabled");
  expect(html).toContain('role="status"');
  expect(html).toContain("spinner");
  expect(html).toContain("Menyimpan");
});
