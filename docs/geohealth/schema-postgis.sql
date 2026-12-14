-- =====================================================================================================
-- MedPro GeoHealth — skema PostgreSQL 14+ / PostGIS 3.1+ untuk backend kelak.
-- MedPro 5.5 sendiri TIDAK memakai basis data ini (data tersimpan lokal di perangkat); skema ini disiapkan agar
-- integrasi server (SATUSEHAT/Kemenkes/BPS/Dinkes) nanti punya struktur yang konsisten dengan aplikasi.
-- Kode wilayah = format Kemendagri: provinsi '32', kab/kota '32.73', kecamatan '32.73.01', desa '32.73.01.1001'.
-- =====================================================================================================
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE SCHEMA IF NOT EXISTS geohealth;
SET search_path = geohealth, public;

-- ---------------------------------------------------------------- jenis
CREATE TYPE region_level AS ENUM ('provinsi', 'kabkota', 'kecamatan', 'desa');
CREATE TYPE facility_type AS ENUM ('rs', 'puskesmas', 'klinik', 'apotek', 'lab', 'lain');
CREATE TYPE measure_type AS ENUM ('kasus', 'kematian', 'insidensi', 'prevalensi', 'cfr', 'cakupan', 'persen', 'nilai');
CREATE TYPE layer_group AS ENUM ('administratif', 'fasilitas', 'penyakit', 'publik', 'lingkungan', 'akses');

-- ---------------------------------------------------------------- sumber data (wajib untuk setiap angka)
CREATE TABLE data_sources (
    id              bigserial PRIMARY KEY,
    name            text NOT NULL,                 -- mis. 'Profil Kesehatan Indonesia 2024'
    publisher       text NOT NULL,                 -- mis. 'Kementerian Kesehatan RI'
    url             text,
    license         text,                          -- mis. 'CC BY 4.0', 'dokumen pemerintah'
    period_start    date,
    period_end      date,
    retrieved_at    timestamptz NOT NULL DEFAULT now(),
    is_demo         boolean NOT NULL DEFAULT false, -- data simulasi selalu bertanda
    verified_by     text,                          -- siapa yang memverifikasi impor
    notes           text
);

-- ---------------------------------------------------------------- wilayah administrasi
CREATE TABLE provinces (
    code            char(2) PRIMARY KEY CHECK (code ~ '^[0-9]{2}$'),
    name            text NOT NULL,
    area_km2        numeric(12, 3),
    population      bigint,
    population_year smallint,
    geom            geometry(MultiPolygon, 4326) NOT NULL,
    geom_simple     geometry(MultiPolygon, 4326),  -- versi sederhana untuk zoom rendah
    source_id       bigint NOT NULL REFERENCES data_sources (id)
);
CREATE TABLE regencies (
    code            char(5) PRIMARY KEY CHECK (code ~ '^[0-9]{2}\.[0-9]{2}$'),
    province_code   char(2) NOT NULL REFERENCES provinces (code),
    name            text NOT NULL,
    is_city         boolean NOT NULL,              -- kota (kode 71–99) vs kabupaten
    area_km2        numeric(12, 3),
    population      bigint,
    population_year smallint,
    geom            geometry(MultiPolygon, 4326) NOT NULL,
    geom_simple     geometry(MultiPolygon, 4326),
    source_id       bigint NOT NULL REFERENCES data_sources (id),
    CHECK (left(code, 2) = province_code)
);
CREATE TABLE districts (
    code            varchar(8) PRIMARY KEY CHECK (code ~ '^[0-9]{2}\.[0-9]{2}\.[0-9]{2}$'),
    regency_code    char(5) NOT NULL REFERENCES regencies (code),
    name            text NOT NULL,
    geom            geometry(MultiPolygon, 4326),  -- boleh kosong bila batas belum tersedia
    source_id       bigint NOT NULL REFERENCES data_sources (id),
    CHECK (left(code, 5) = regency_code)
);
CREATE TABLE villages (
    code            varchar(13) PRIMARY KEY CHECK (code ~ '^[0-9]{2}\.[0-9]{2}\.[0-9]{2}\.[0-9]{4}$'),
    district_code   varchar(8) NOT NULL REFERENCES districts (code),
    name            text NOT NULL,
    is_kelurahan    boolean,
    geom            geometry(MultiPolygon, 4326),  -- banyak batas desa masih indikatif
    boundary_status text CHECK (boundary_status IN ('definitif', 'indikatif', 'belum')),
    source_id       bigint NOT NULL REFERENCES data_sources (id),
    CHECK (left(code, 8) = district_code)
);
CREATE INDEX provinces_geom_gix ON provinces USING gist (geom);
CREATE INDEX regencies_geom_gix ON regencies USING gist (geom);
CREATE INDEX regencies_prov_ix ON regencies (province_code);
CREATE INDEX districts_geom_gix ON districts USING gist (geom);
CREATE INDEX districts_reg_ix ON districts (regency_code);
CREATE INDEX villages_geom_gix ON villages USING gist (geom);
CREATE INDEX villages_dist_ix ON villages (district_code);

-- ---------------------------------------------------------------- fasilitas kesehatan (titik lembaga, BUKAN pasien)
CREATE TABLE healthcare_facilities (
    id              bigserial PRIMARY KEY,
    external_id     text,                          -- mis. kode faskes / ID SATUSEHAT
    name            text NOT NULL,
    type            facility_type NOT NULL,
    ownership       text,
    address         text,
    regency_code    char(5) REFERENCES regencies (code),
    district_code   varchar(8) REFERENCES districts (code),
    geom            geometry(Point, 4326) NOT NULL,
    valid_from      date,
    valid_to        date,
    source_id       bigint NOT NULL REFERENCES data_sources (id),
    updated_at      timestamptz NOT NULL DEFAULT now(),
    UNIQUE (source_id, external_id)
);
CREATE INDEX facilities_geom_gix ON healthcare_facilities USING gist (geom);
CREATE INDEX facilities_reg_ix ON healthcare_facilities (regency_code, type);

-- ---------------------------------------------------------------- statistik (AGREGAT per wilayah)
CREATE TABLE disease_statistics (
    id              bigserial PRIMARY KEY,
    disease_name    text NOT NULL,
    icd10           varchar(8),                    -- mis. 'A15'–'A19' untuk TB
    region_code     varchar(13) NOT NULL,
    region_level    region_level NOT NULL,
    year            smallint NOT NULL,
    period_start    date,
    period_end      date,
    cases           integer CHECK (cases >= 0),
    deaths          integer CHECK (deaths >= 0),
    population      bigint CHECK (population > 0), -- penyebut dari sumber yang sama (bila ada)
    source_id       bigint NOT NULL REFERENCES data_sources (id),
    created_at      timestamptz NOT NULL DEFAULT now(),
    UNIQUE (disease_name, region_code, year, source_id)
);
CREATE INDEX disease_stats_ix ON disease_statistics (disease_name, year, region_level);

CREATE TABLE epidemiology_indicators (
    id              bigserial PRIMARY KEY,
    indicator_code  text NOT NULL,                 -- mis. 'imunisasi_dasar_lengkap'
    name            text NOT NULL,
    measure         measure_type NOT NULL,
    unit            text NOT NULL,                 -- mis. '%', 'per 100.000 penduduk'
    region_code     varchar(13) NOT NULL,
    region_level    region_level NOT NULL,
    year            smallint NOT NULL,
    value           numeric,
    numerator       numeric,
    denominator     numeric,
    source_id       bigint NOT NULL REFERENCES data_sources (id),
    UNIQUE (indicator_code, region_code, year, source_id)
);
CREATE TABLE environmental_indicators (
    id              bigserial PRIMARY KEY,
    indicator_code  text NOT NULL,                 -- mis. 'kejadian_banjir', 'ispu_pm25'
    name            text NOT NULL,
    unit            text NOT NULL,
    region_code     varchar(13) NOT NULL,
    region_level    region_level NOT NULL,
    period_start    date NOT NULL,
    period_end      date NOT NULL,
    value           numeric,
    geom            geometry(Geometry, 4326),      -- opsional: area rawan (poligon)
    source_id       bigint NOT NULL REFERENCES data_sources (id)
);
CREATE INDEX env_geom_gix ON environmental_indicators USING gist (geom);

-- ---------------------------------------------------------------- katalog lapisan peta
CREATE TABLE map_layers (
    id              bigserial PRIMARY KEY,
    slug            text UNIQUE NOT NULL,          -- mis. 'penyakit-tb-kabkota-2024'
    grp             layer_group NOT NULL,
    title           text NOT NULL,
    description     text,
    min_zoom        real NOT NULL DEFAULT 0,
    max_zoom        real NOT NULL DEFAULT 14,
    default_on      boolean NOT NULL DEFAULT false, -- jangan memuat semua lapisan sekaligus
    style           jsonb,                         -- potongan gaya MapLibre
    source_id       bigint REFERENCES data_sources (id)
);

-- ---------------------------------------------------------------- penyamaran sel kecil untuk tampilan publik
-- Jumlah 1..4 disamarkan (NULL + tanda), sehingga kelompok kecil tidak dapat dikenali ulang.
CREATE VIEW disease_statistics_public AS
SELECT d.id, d.disease_name, d.icd10, d.region_code, d.region_level, d.year, d.period_start, d.period_end,
       CASE WHEN d.cases BETWEEN 1 AND 4 THEN NULL ELSE d.cases END AS cases,
       CASE WHEN d.deaths BETWEEN 1 AND 4 THEN NULL ELSE d.deaths END AS deaths,
       (d.cases BETWEEN 1 AND 4) AS cases_suppressed,
       (d.deaths BETWEEN 1 AND 4) AS deaths_suppressed,
       CASE WHEN d.cases BETWEEN 1 AND 4 THEN NULL
            ELSE round(d.cases::numeric * 100000 / NULLIF(d.population, 0), 2) END AS cases_per_100k,
       s.name AS source_name, s.publisher, s.is_demo
FROM disease_statistics d JOIN data_sources s ON s.id = d.source_id;

-- ---------------------------------------------------------------- peran & row-level security
DO $$ BEGIN
    CREATE ROLE geo_admin NOLOGIN;   -- impor & kelola data
    CREATE ROLE geo_analyst NOLOGIN; -- baca data agregat lengkap (tanpa penyamaran) untuk analisis internal
    CREATE ROLE geo_viewer NOLOGIN;  -- baca view publik saja
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

GRANT USAGE ON SCHEMA geohealth TO geo_admin, geo_analyst, geo_viewer;
GRANT SELECT ON provinces, regencies, districts, villages, map_layers, data_sources TO geo_admin, geo_analyst, geo_viewer;
GRANT SELECT ON healthcare_facilities TO geo_analyst, geo_viewer;
GRANT SELECT ON disease_statistics_public TO geo_analyst, geo_viewer;
GRANT SELECT ON disease_statistics, epidemiology_indicators, environmental_indicators TO geo_analyst;
GRANT ALL ON ALL TABLES IN SCHEMA geohealth TO geo_admin;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA geohealth TO geo_admin;

ALTER TABLE disease_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE healthcare_facilities ENABLE ROW LEVEL SECURITY;
-- analis/pemirsa hanya melihat data non-DEMO yang sumbernya sudah diverifikasi; admin melihat semua
CREATE POLICY ds_admin ON disease_statistics TO geo_admin USING (true) WITH CHECK (true);
CREATE POLICY ds_read ON disease_statistics FOR SELECT TO geo_analyst
    USING (EXISTS (SELECT 1 FROM data_sources s WHERE s.id = source_id AND s.verified_by IS NOT NULL AND NOT s.is_demo));
CREATE POLICY fac_admin ON healthcare_facilities TO geo_admin USING (true) WITH CHECK (true);
CREATE POLICY fac_read ON healthcare_facilities FOR SELECT TO geo_analyst, geo_viewer
    USING (valid_to IS NULL OR valid_to >= current_date);

-- ---------------------------------------------------------------- ubin vektor untuk pemuatan berbasis viewport
-- GET /tiles/kabkota/{z}/{x}/{y}.pbf  →  SELECT geohealth.mvt_regencies(z, x, y);
CREATE OR REPLACE FUNCTION mvt_regencies(z integer, x integer, y integer) RETURNS bytea
LANGUAGE sql STABLE PARALLEL SAFE AS $$
    SELECT ST_AsMVT(t, 'kabkota', 4096, 'geom')
    FROM (
        SELECT r.code AS kode, r.name AS nama, r.province_code AS prov,
               ST_AsMVTGeom(ST_Transform(CASE WHEN z < 7 THEN coalesce(r.geom_simple, r.geom) ELSE r.geom END, 3857),
                            ST_TileEnvelope(z, x, y), 4096, 64, true) AS geom
        FROM regencies r
        WHERE r.geom && ST_Transform(ST_TileEnvelope(z, x, y, margin => 64.0 / 4096), 4326)
    ) t WHERE t.geom IS NOT NULL;
$$;
CREATE OR REPLACE FUNCTION mvt_districts(z integer, x integer, y integer) RETURNS bytea
LANGUAGE sql STABLE PARALLEL SAFE AS $$
    SELECT ST_AsMVT(t, 'kecamatan', 4096, 'geom')
    FROM (
        SELECT d.code AS kode, d.name AS nama, d.regency_code AS kab,
               ST_AsMVTGeom(ST_Transform(d.geom, 3857), ST_TileEnvelope(z, x, y), 4096, 64, true) AS geom
        FROM districts d
        WHERE z >= 8 AND d.geom IS NOT NULL
          AND d.geom && ST_Transform(ST_TileEnvelope(z, x, y, margin => 64.0 / 4096), 4326)
    ) t WHERE t.geom IS NOT NULL;
$$;
-- Fasilitas: kirim per viewport + kluster di sisi klien (MapLibre) atau ST_ClusterDBSCAN di server untuk zoom rendah.
GRANT EXECUTE ON FUNCTION mvt_regencies(integer, integer, integer), mvt_districts(integer, integer, integer) TO geo_analyst, geo_viewer;
