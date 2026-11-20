import { describe, expect, it, vi } from "vitest";
import { JPEG_QUALITY, MAX_EDGE_PIXELS, fittedSize, resizeIdentityPhoto } from "@/features/partner-portal/lib/resize-identity-photo";

describe("fittedSize", () => {
  it("laisse une photo déjà petite intacte", () => {
    expect(fittedSize(1200, 900)).toEqual({ width: 1200, height: 900 });
  });

  it("ramène le plus grand côté à la limite en gardant le rapport", () => {
    expect(fittedSize(4032, 3024)).toEqual({ width: MAX_EDGE_PIXELS, height: 1500 });
    expect(fittedSize(3024, 4032)).toEqual({ width: 1500, height: MAX_EDGE_PIXELS });
  });
});

describe("resizeIdentityPhoto", () => {
  it("produit un JPEG aux dimensions réduites", async () => {
    const close = vi.fn();
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ width: 4000, height: 2000, close }));
    const drawImage = vi.fn();
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ({ drawImage }),
      toBlob: (callback: (blob: Blob) => void, type: string, quality: number) => {
        expect(type).toBe("image/jpeg");
        expect(quality).toBe(JPEG_QUALITY);
        callback(new Blob(["x"], { type: "image/jpeg" }));
      },
    };
    vi.spyOn(document, "createElement").mockReturnValue(canvas as unknown as HTMLCanvasElement);

    const result = await resizeIdentityPhoto(new File(["x"], "carte.jpg", { type: "image/jpeg" }));

    expect(result.contentType).toBe("image/jpeg");
    expect(result.blob.type).toBe("image/jpeg");
    expect(result.width).toBe(MAX_EDGE_PIXELS);
    expect(result.height).toBe(1000);
    expect(canvas.width).toBe(MAX_EDGE_PIXELS);
    expect(canvas.height).toBe(1000);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, MAX_EDGE_PIXELS, 1000);
    // Le bitmap d'origine est libéré : la photo ne reste pas en mémoire.
    expect(close).toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});
