//! Benchmarks for the cross-reference database: adding references, building
//! the lookup indices, and querying by target and by source address.

use battlemagic_analyzer::types::XrefType;
use battlemagic_analyzer::xref::XrefDatabase;
use criterion::{black_box, criterion_group, criterion_main, BenchmarkId, Criterion, Throughput};

/// A "hot" target that a quarter of all references point at.
const HOT_TARGET: u32 = 0x0001_0000;
const CODE_BASE: u32 = 0x0000_8000;

/// Fill a database with `count` references shaped like real firmware: mostly
/// calls and branches, some data reads and writes, with one heavily used target.
fn populate(count: usize) -> XrefDatabase {
    let mut db = XrefDatabase::with_capacity(count);
    for i in 0..count {
        let from = CODE_BASE + (i as u32) * 4;
        let (to, kind, mnemonic, operands) = match i % 4 {
            0 => (HOT_TARGET, XrefType::Call, "bl", "#0x10000"),
            1 => (CODE_BASE + ((i as u32 * 7) % count as u32) * 4, XrefType::Branch, "b", "#target"),
            2 => (0x2000_0000 + (i as u32 % 256) * 4, XrefType::DataRead, "ldr", "r0, [pc, #0x10]"),
            _ => (0x2000_0000 + (i as u32 % 256) * 4, XrefType::DataWrite, "str", "r0, [r1]"),
        };
        db.add_xref(from, to, kind, mnemonic, operands);
    }
    db
}

fn bench_build(c: &mut Criterion) {
    let mut group = c.benchmark_group("xref_build");
    for size in [100usize, 1_000, 10_000, 50_000] {
        group.throughput(Throughput::Elements(size as u64));
        group.bench_with_input(BenchmarkId::new("add_xrefs", size), &size, |b, &size| {
            b.iter(|| black_box(populate(size)));
        });
        group.bench_with_input(BenchmarkId::new("build_indices", size), &size, |b, &size| {
            let db = populate(size);
            b.iter_batched(
                || XrefDatabase::with_capacity(size),
                |mut fresh| {
                    for x in db.get_all_xrefs() {
                        fresh.add_xref(x.from_addr, x.to_addr, x.xref_type, &x.instruction, &x.operands);
                    }
                    fresh.build_indices();
                    black_box(fresh)
                },
                criterion::BatchSize::LargeInput,
            );
        });
    }
    group.finish();
}

fn bench_queries(c: &mut Criterion) {
    let mut group = c.benchmark_group("xref_queries");
    let mut db = populate(10_000);
    db.build_indices();

    group.bench_function("get_xrefs_to_hot", |b| {
        b.iter(|| black_box(db.get_xrefs_to(black_box(HOT_TARGET))));
    });
    group.bench_function("get_xrefs_to_cold", |b| {
        b.iter(|| black_box(db.get_xrefs_to(black_box(0xDEAD_BEEF))));
    });
    group.bench_function("get_xrefs_from", |b| {
        b.iter(|| black_box(db.get_xrefs_from(black_box(CODE_BASE))));
    });
    group.bench_function("count", |b| {
        b.iter(|| black_box(db.count()));
    });
    group.finish();
}

criterion_group!(benches, bench_build, bench_queries);
criterion_main!(benches);
