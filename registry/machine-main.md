# MACHINE-MAIN (the operator's rig) - gathered once 2026-12-23, canon, never re-probe
# this is THE design spec: if it runs here it runs anywhere

## chassis
Acer Nitro N20-100-RPL - prebuilt gaming desktop (NOT a laptop)

## cpu
13th gen intel i5-13420H - mobile silicon in desktop chassis
8 cores (4p+4e) / 12 threads, base 2.1ghz

## ram
16gb total: 2x8gb 3200MTs dual channel
OPERATIONAL REALITY: ~9gb baseline consumed by os+estate, 5-6gb working headroom.
ram is the ration, vram is the budget

## gpu
nvidia rtx 5060, 8151MiB vram, driver 621.47, vbios 98.06.39.40.b3
blackwell gen: dlss4, work graphs capable, directstorage capable

## storage
C: 954gb internal ssd (TWSC budget nvme/sata) - the FAST disk
E: 3.7tb seagate one touch hub - EXTERNAL USB HDD. the bulk store.
   WARNING: usb spinner = terrible random io. the flat-directory stalls
   and lockup-adjacent hangs trace here. cooked tiles stream from this
   at runtime - io latency is a design input not an afterthought.
   hot data belongs on C:, bulk archive on E:
usb: 59gb stick also present (probably transient)

## os
windows 11 home build 26300
win11-lean measured layers + gameoptimizer active (estate infra)

## displays/limits that matter
- 16gb ram ceiling shapes EVERYTHING - pipelines sequential, no parallel farms
- E: is fine for sequential cook writes, risky for random tile streaming
