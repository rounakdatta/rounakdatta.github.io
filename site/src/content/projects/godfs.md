---
title: "GoDFS"
github: "https://github.com/rounakdatta/GoDFS"
logo: "../../assets/images/projects/godfs_logo.svg"
logoStyle: mark
note: "/notes/godfs/"
order: 11
---

Halfway through *Designing Data-Intensive Applications*, reading about GFS and HDFS stopped being enough, so I built a small one in Go. One NameNode knows where every block lives, the DataNodes keep them, and the client does all the talking. The NameNode is the single point of contact and, as is tradition, of failure.
