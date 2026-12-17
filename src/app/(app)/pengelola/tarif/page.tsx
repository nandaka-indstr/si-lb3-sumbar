import { Save } from "lucide-react";
import { wajibPengelola } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Alert, Card, CardContent, Field, Input, PageHeader, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { DaftarKarakteristik, KodeLimbah } from "@/components/badges";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { simpanTarif } from "@/app/actions/pengelola";

export const metadata = { title: "Tarif Layanan" };

export default async function TarifPage() {
  const { pengelolaId } = await wajibPengelola();
  const [pg, jenis] = await Promise.all([
    prisma.pengelola.findUniqueOrThrow({ where: { id: pengelolaId }, include: { tarif: true } }),
    prisma.jenisLimbah.findMany({ orderBy: { kode: "asc" } }),
  ]);
  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Tarif Layanan" deskripsi="Harga per kg tiap jenis limbah yang dilayani, biaya angkut per km, dan biaya minimum. Dipakai pada perbandingan biaya (P2) dan pencarian SAW (P1)." />
      <Alert variant="warning">Angka tarif pada prototipe ini bersifat ilustratif, bukan harga pasar.</Alert>
      <ActionForm action={simpanTarif} className="flex flex-col gap-4">
        <Card className="p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Biaya angkut per km (Rp)" htmlFor="angkut" hint="Dihitung pergi-pulang (× 2)">
              <Input id="angkut" name="biayaAngkutPerKm" type="number" min={1} step={500} defaultValue={pg.biayaAngkutPerKm} required />
            </Field>
            <Field label="Biaya minimum per order (Rp)" htmlFor="minimum">
              <Input id="minimum" name="biayaMinimum" type="number" min={0} step={50000} defaultValue={pg.biayaMinimum} required />
            </Field>
          </div>
        </Card>
        <Card>
          <CardContent className="p-0">
            <Table>
              <THead>
                <tr>
                  <TH>Jenis limbah</TH>
                  <TH>Karakteristik</TH>
                  <TH className="w-44">Harga per kg (Rp)</TH>
                  <TH>Aktif</TH>
                </tr>
              </THead>
              <TBody>
                {jenis.map((j) => {
                  const t = pg.tarif.find((x) => x.jenisLimbahId === j.id);
                  return (
                    <TR key={j.id}>
                      <TD>
                        <KodeLimbah kode={j.kode} nama={j.nama} />
                      </TD>
                      <TD>
                        <DaftarKarakteristik json={j.karakteristik} />
                      </TD>
                      <TD>
                        <Input name={`harga_${j.id}`} type="number" min={0} step={100} defaultValue={t?.hargaPerKg ?? ""} placeholder="tidak dilayani" aria-label={`Harga ${j.kode}`} />
                      </TD>
                      <TD>
                        <input type="checkbox" name={`aktif_${j.id}`} defaultChecked={t?.aktif ?? false} className="size-4 accent-teal-700" aria-label={`Aktif ${j.kode}`} />
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </CardContent>
        </Card>
        <div>
          <SubmitButton>
            <Save /> Simpan tarif
          </SubmitButton>
        </div>
      </ActionForm>
    </div>
  );
}
