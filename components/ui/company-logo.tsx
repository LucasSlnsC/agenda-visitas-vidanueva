import Image from "next/image";

export function CompanyLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center" aria-label="VidaNueva Inmobiliaria">
      <Image
        src="/vidanueva-logo.jpeg"
        alt="VidaNueva Inmobiliaria"
        width={compact ? 150 : 190}
        height={compact ? 43 : 54}
        priority
        className="h-auto w-[150px] rounded-md object-contain sm:w-[190px]"
      />
    </div>
  );
}
