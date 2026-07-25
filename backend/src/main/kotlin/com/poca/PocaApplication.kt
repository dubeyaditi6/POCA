package com.poca

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication

@SpringBootApplication
class PocaApplication

fun main(args: Array<String>) {
    runApplication<PocaApplication>(*args)
}
