#include "core.h"

#include <cstring>
#include <vector>

namespace {

const int TITLE_MIN = 3, TITLE_MAX = 150;
const int DESCRIPTION_MIN = 10, DESCRIPTION_MAX = 2000;

// UTF-8 мәтінінен бір таңбаны оқып, көрсеткішті келесі таңбаға жылжытады
uint32_t next_char(const char*& p) {
    unsigned char c = static_cast<unsigned char>(*p++);
    if (c < 0x80) return c;
    int extra = c >= 0xF0 ? 3 : c >= 0xE0 ? 2 : 1;
    uint32_t code = c & (0x3F >> extra);
    while (extra-- > 0 && (*p & 0xC0) == 0x80)
        code = (code << 6) | (*p++ & 0x3F);
    return code;
}

// Бас әріпті кіші әріпке ауыстырады: латын, орыс және қазақ әріптері
uint32_t to_lower(uint32_t c) {
    if (c >= 'A' && c <= 'Z') return c + 32;
    if (c >= 0x0410 && c <= 0x042F) return c + 0x20;  // А-Я
    if (c >= 0x0400 && c <= 0x040F) return c + 0x50;  // Ё, І
    bool pairs = (c >= 0x048A && c <= 0x04BF) || (c >= 0x04D0 && c <= 0x04FF);
    if (pairs && c % 2 == 0) return c + 1;            // Ә Ғ Қ Ң Ө Ұ Ү Һ
    return c;
}

std::vector<uint32_t> normalize(const char* text) {
    std::vector<uint32_t> result;
    while (*text) result.push_back(to_lower(next_char(text)));
    return result;
}

// Сызықтық іздеу: үзінді мәтіннің әр орнынан бастап салыстырылады
bool contains(const std::vector<uint32_t>& text,
              const std::vector<uint32_t>& part) {
    if (part.empty()) return true;
    for (size_t start = 0; start + part.size() <= text.size(); start++) {
        size_t i = 0;
        while (i < part.size() && text[start + i] == part[i]) i++;
        if (i == part.size()) return true;
    }
    return false;
}

bool is_closed(int status) {
    return status == ST_DONE || status == ST_REJECTED;
}

}  // namespace

int sd_text_length(const char* text) {
    int length = 0;
    while (*text) {
        next_char(text);
        length++;
    }
    return length;
}

int sd_validate_ticket(const char* title, int category, int category_count,
                       const char* description) {
    int errors = 0;
    int title_length = sd_text_length(title);
    int description_length = sd_text_length(description);
    if (title_length < TITLE_MIN || title_length > TITLE_MAX)
        errors |= ERR_TITLE;
    if (category < 0 || category >= category_count) errors |= ERR_CATEGORY;
    if (description_length < DESCRIPTION_MIN ||
        description_length > DESCRIPTION_MAX)
        errors |= ERR_DESCRIPTION;
    return errors;
}

int sd_can_change(int role, int status, int has_worker, int new_status) {
    if (is_closed(status)) return 0;
    if (role == ROLE_WORKER) {
        if (!has_worker) return 0;
        if (status == ST_ASSIGNED)
            return new_status == ST_IN_PROGRESS || new_status == ST_REJECTED;
        if (status == ST_IN_PROGRESS) return is_closed(new_status);
        return 0;
    }
    if (role == ROLE_DISPATCHER) {
        if (new_status == ST_REJECTED) return 1;
        if (!has_worker) return 0;
        if (new_status == ST_IN_PROGRESS) return status != ST_IN_PROGRESS;
        return new_status == ST_DONE;
    }
    return 0;  // өтініш беруші мәртебені өзгерте алмайды
}

int sd_image_kind(const uint8_t* data, int size) {
    if (size >= 3 && data[0] == 0xFF && data[1] == 0xD8 && data[2] == 0xFF)
        return IMG_JPEG;
    if (size >= 8 && std::memcmp(data, "\x89PNG\r\n\x1A\n", 8) == 0)
        return IMG_PNG;
    if (size >= 6 && std::memcmp(data, "GIF8", 4) == 0) return IMG_GIF;
    if (size >= 12 && std::memcmp(data, "RIFF", 4) == 0 &&
        std::memcmp(data + 8, "WEBP", 4) == 0)
        return IMG_WEBP;
    return IMG_NONE;
}

int sd_filter(const TicketRow* rows, int count, const char* texts,
              const char* query, int status, int category, int32_t* result) {
    std::vector<uint32_t> part = normalize(query);
    int found = 0;
    for (int i = 0; i < count; i++) {
        if (status >= 0 && rows[i].status != status) continue;
        if (category >= 0 && rows[i].category != category) continue;
        if (!contains(normalize(texts + rows[i].text_offset), part)) continue;
        result[found++] = i;
    }
    return found;
}

void sd_count_statuses(const TicketRow* rows, int count, int32_t* counts) {
    for (int s = 0; s < ST_COUNT; s++) counts[s] = 0;
    for (int i = 0; i < count; i++)
        if (rows[i].status >= 0 && rows[i].status < ST_COUNT)
            counts[rows[i].status]++;
}

int sd_percent(int done, int rejected) {
    int closed = done + rejected;
    if (closed == 0) return -1;
    // Бүтін санға дейін дөңгелектеу
    return (done * 200 + closed) / (closed * 2);
}

void sd_report(const TicketRow* rows, int count,
               ReportRow* report, int workers) {
    for (int w = 0; w < workers; w++) {
        ReportRow& line = report[w];
        std::vector<TicketRow> own;
        int64_t minutes = 0;
        for (int i = 0; i < count; i++) {
            if (rows[i].worker_id != line.worker_id) continue;
            own.push_back(rows[i]);
            if (rows[i].status == ST_DONE)
                minutes += rows[i].closed_min - rows[i].created_min;
        }
        int own_count = static_cast<int>(own.size());
        sd_count_statuses(own.data(), own_count, line.counts);
        int done = line.counts[ST_DONE];
        line.percent = sd_percent(done, line.counts[ST_REJECTED]);
        line.avg_minutes =
            done == 0 ? -1 : static_cast<int32_t>(minutes / done);
    }
}
