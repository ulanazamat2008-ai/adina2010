// C++ алгоритмдерін тексеретін шағын бағдарлама.
// Құрастыру: g++ -std=c++17 -Wall -Wextra tests/CoreTests/core_tests.cpp src/Core/core.cpp -o core_tests
#include "../../src/Core/core.h"

#include <cstdio>
#include <string>

static int failed = 0, number = 0;

static void check(const char* name, long expected, long actual) {
    number++;
    bool ok = expected == actual;
    if (!ok) failed++;
    std::printf("%2d %-46s expected=%-4ld actual=%-4ld %s\n", number, name, expected, actual, ok ? "OK" : "FAIL");
}

int main() {
    std::string ten = "Кран ағып ", max_title, long_title;
    for (int i = 0; i < 150; i++) max_title += "ә";
    long_title = max_title + "ә";
    const char* text = "Кран ағып тұр";

    check("text_length: empty", 0, sd_text_length(""));
    check("text_length: 'Қызмет'", 6, sd_text_length("Қызмет"));
    check("validate: correct ticket", 0, sd_validate_ticket("Кран", 1, 6, text));
    check("validate: empty form", 7, sd_validate_ticket("", -1, 6, ""));
    check("validate: title 2 chars", ERR_TITLE, sd_validate_ticket("Үй", 0, 6, text));
    check("validate: title 3 chars", 0, sd_validate_ticket("Шам", 0, 6, text));
    check("validate: title 150 chars", 0, sd_validate_ticket(max_title.c_str(), 0, 6, text));
    check("validate: title 151 chars", ERR_TITLE, sd_validate_ticket(long_title.c_str(), 0, 6, text));
    check("validate: description 9 chars", ERR_DESCRIPTION, sd_validate_ticket("Кран", 0, 6, "Кран ағып"));
    check("validate: description 10 chars", 0, sd_validate_ticket("Кран", 0, 6, ten.c_str()));

    check("change: worker assigned -> in_progress", 1, sd_can_change(ROLE_WORKER, ST_ASSIGNED, 1, ST_IN_PROGRESS));
    check("change: worker assigned -> done", 0, sd_can_change(ROLE_WORKER, ST_ASSIGNED, 1, ST_DONE));
    check("change: worker in_progress -> done", 1, sd_can_change(ROLE_WORKER, ST_IN_PROGRESS, 1, ST_DONE));
    check("change: requester new -> rejected", 0, sd_can_change(ROLE_REQUESTER, ST_NEW, 0, ST_REJECTED));
    check("change: dispatcher new -> done, no worker", 0, sd_can_change(ROLE_DISPATCHER, ST_NEW, 0, ST_DONE));
    check("change: dispatcher new -> rejected", 1, sd_can_change(ROLE_DISPATCHER, ST_NEW, 0, ST_REJECTED));
    check("change: dispatcher done -> rejected", 0, sd_can_change(ROLE_DISPATCHER, ST_DONE, 1, ST_REJECTED));

    // 5 өтінім: мәтіндер бір буферде, араларында нөлдік таңба
    const char texts[] = "Принтер қосылмайды\0Кран ағып тұр\0Жарық жыпылықтайды\0Ортақ ПАПКА ашылмайды\0Жаңа КРЕСЛО";
    int off[5] = {0}, n = 0;
    for (int i = 0; i < (int)sizeof(texts) - 1 && n < 4; i++) if (!texts[i]) off[++n] = i + 1;
    TicketRow rows[5] = {
        {1, ST_NEW, 0, 0, 1000, 0, off[0]},       {2, ST_ASSIGNED, 1, 5, 1000, 0, off[1]},
        {3, ST_IN_PROGRESS, 2, 4, 1000, 0, off[2]}, {4, ST_DONE, 0, 4, 1000, 1240, off[3]},
        {5, ST_REJECTED, 4, 0, 1000, 1060, off[4]}};
    int32_t found[5], counts[ST_COUNT];

    check("filter: empty query", 5, sd_filter(rows, 5, texts, "", -1, -1, found));
    check("filter: 'КРАН'", 1, sd_filter(rows, 5, texts, "КРАН", -1, -1, found));
    check("filter: index of 'КРАН'", 1, found[0]);
    check("filter: 'ҚОСЫЛМАЙДЫ' (Kazakh letters)", 1, sd_filter(rows, 5, texts, "ҚОСЫЛМАЙДЫ", -1, -1, found));
    check("filter: 'папка'", 1, sd_filter(rows, 5, texts, "папка", -1, -1, found));
    check("filter: 'лифт'", 0, sd_filter(rows, 5, texts, "лифт", -1, -1, found));
    check("filter: category IT", 2, sd_filter(rows, 5, texts, "", -1, 0, found));
    check("filter: category IT + status done", 1, sd_filter(rows, 5, texts, "", ST_DONE, 0, found));
    check("filter: no tickets", 0, sd_filter(rows, 0, texts, "", -1, -1, found));

    sd_count_statuses(rows, 5, counts);
    check("count: status new", 1, counts[ST_NEW]);
    check("percent: 0 and 0", -1, sd_percent(0, 0));
    check("percent: 1 and 1", 50, sd_percent(1, 1));
    check("percent: 2 and 1", 67, sd_percent(2, 1));
    check("percent: 1 and 7", 13, sd_percent(1, 7));

    ReportRow report[2] = {{4, {0}, 0, 0}, {5, {0}, 0, 0}};
    sd_report(rows, 5, report, 2);
    check("report: worker 4 percent", 100, report[0].percent);
    check("report: worker 4 average minutes", 240, report[0].avg_minutes);
    check("report: worker 5 percent (none closed)", -1, report[1].percent);

    const uint8_t png[] = {0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'}, jpg[] = {0xFF, 0xD8, 0xFF, 0xE0};
    check("image: png", IMG_PNG, sd_image_kind(png, 8));
    check("image: jpeg", IMG_JPEG, sd_image_kind(jpg, 4));
    check("image: text file", IMG_NONE, sd_image_kind(reinterpret_cast<const uint8_t*>("<?php echo 1;"), 13));

    std::printf("total=%d failed=%d\n", number, failed);
    return failed;
}
